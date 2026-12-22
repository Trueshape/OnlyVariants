// Vercel function: keeps the owner's lists in a Turso database. Every request
// needs the sync password; the database token never leaves the server.
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

// One owner today. The column is there so more people could be added without
// moving these rows.
const OWNER = 'me';
// The local app runs on this origin and talks to the online function.
const ORIGINS = ['http://localhost:5181'];
// Wrong passwords allowed from one address before it has to wait.
const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

type Arg = { type: 'text'; value: string };
type Statement = { sql: string; args?: Arg[] };

const text = (value: string): Arg => ({ type: 'text', value });
const digest = (s: string) => createHash('sha256').update(s).digest();

async function pipeline(requests: object[]) {
  const url = process.env.TURSO_DATABASE_URL!.replace(/^libsql:/, 'https:');
  const response = await fetch(`${url}/v2/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.TURSO_AUTH_TOKEN}` },
    body: JSON.stringify({
      requests: [...requests, { type: 'close' }],
    }),
  });
  if (!response.ok) throw new Error(`Turso answered ${response.status}`);
  const { results } = (await response.json()) as { results: any[] };
  if (results.some((r) => r.type === 'error')) throw new Error('Turso query failed');
  return results;
}

const run = (statements: Statement[]) => pipeline(statements.map((stmt) => ({ type: 'execute', stmt })));

/** Runs the statements all together or not at all; how many rows each touched. */
async function transaction(statements: Statement[]): Promise<number[]> {
  const steps: { stmt: Statement; condition?: object }[] = [{ stmt: { sql: 'BEGIN IMMEDIATE' } }];
  for (const stmt of [...statements, { sql: 'COMMIT' }]) {
    steps.push({ stmt, condition: { type: 'ok', step: steps.length - 1 } });
  }
  steps.push({ stmt: { sql: 'ROLLBACK' }, condition: { type: 'not', cond: { type: 'ok', step: steps.length - 1 } } });
  const [{ response }] = await pipeline([{ type: 'batch', batch: { steps } }]);
  const { step_results, step_errors } = response.result;
  if (step_errors.some(Boolean)) throw new Error('Turso transaction failed');
  return step_results.slice(1, statements.length + 1).map((r: any) => r.affected_row_count);
}

export async function handle(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') ?? '';
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    headers['Access-Control-Allow-Methods'] = 'GET, PUT';
  }
  const reply = (status: number, body?: unknown) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

  if (request.method === 'OPTIONS') return reply(204);

  const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, SYNC_PASSWORD } = process.env;
  if (!TURSO_DATABASE_URL || !TURSO_AUTH_TOKEN || !SYNC_PASSWORD) return reply(503);
  const table: Statement = {
    sql: 'CREATE TABLE IF NOT EXISTS kv (owner TEXT, key TEXT, value TEXT NOT NULL, PRIMARY KEY (owner, key))',
  };

  try {
    const address = digest(request.headers.get('x-real-ip') ?? '').toString('hex');
    const since = text(String(Date.now() - FAILURE_WINDOW_MS));
    const checked = await run([
      table,
      {
        sql: "SELECT COUNT(*) FROM kv WHERE owner = 'failure' AND key LIKE ? AND CAST(value AS INTEGER) > CAST(? AS INTEGER)",
        args: [text(`${address}:%`), since],
      },
    ]);
    if (Number(checked[1].response.result.rows[0][0].value) >= MAX_FAILURES) return reply(429);

    const given = request.headers.get('authorization') ?? '';
    if (!timingSafeEqual(digest(given), digest(`Bearer ${encodeURIComponent(SYNC_PASSWORD)}`))) {
      await run([
        {
          sql: "DELETE FROM kv WHERE owner = 'failure' AND CAST(value AS INTEGER) <= CAST(? AS INTEGER)",
          args: [since],
        },
        {
          sql: "INSERT INTO kv (owner, key, value) VALUES ('failure', ?, ?)",
          args: [text(`${address}:${randomUUID()}`), text(String(Date.now()))],
        },
      ]);
      return reply(401);
    }

    if (request.method === 'GET') {
      // The version first: if something is saved in between, the version is the
      // old one and the next upload is refused instead of overwriting it.
      const results = await run([
        { sql: "SELECT value FROM kv WHERE owner = 'version' AND key = ?", args: [text(OWNER)] },
        { sql: 'SELECT key, value FROM kv WHERE owner = ?', args: [text(OWNER)] },
      ]);
      const [versions, rows]: { value: string }[][][] = results.map((r) => r.response?.result?.rows);
      return reply(200, {
        data: Object.fromEntries(rows.map(([k, v]) => [k.value, v.value])),
        version: versions[0]?.[0].value ?? '0',
      });
    }
    if (request.method === 'PUT') {
      // A null value removes the key (a deleted list).
      // `version` is the one the upload was worked out from; a page opened before
      // versions existed sends none.
      const { data, version } = (await request.json()) as { data: Record<string, string | null>; version?: string };
      const next = randomUUID();
      const current = "EXISTS (SELECT 1 FROM kv WHERE owner = 'version' AND key = ? AND value = ?)";
      const [, moved] = await transaction([
        { sql: "INSERT OR IGNORE INTO kv (owner, key, value) VALUES ('version', ?, '0')", args: [text(OWNER)] },
        {
          sql: `UPDATE kv SET value = ? WHERE owner = 'version' AND key = ?${version === undefined ? '' : ' AND value = ?'}`,
          args: [text(next), text(OWNER), ...(version === undefined ? [] : [text(version)])],
        },
        // These do nothing when the version had already moved on.
        ...Object.entries(data).map(([key, value]) =>
          value === null
            ? {
                sql: `DELETE FROM kv WHERE owner = ? AND key = ? AND ${current}`,
                args: [text(OWNER), text(key), text(OWNER), text(next)],
              }
            : {
                sql: `INSERT INTO kv (owner, key, value) SELECT ?, ?, ? WHERE ${current} ON CONFLICT (owner, key) DO UPDATE SET value = excluded.value`,
                args: [text(OWNER), text(key), text(value), text(OWNER), text(next)],
              }
        ),
      ]);
      return moved ? reply(200, {}) : reply(409);
    }
    return reply(405);
  } catch {
    return reply(502);
  }
}

export default { fetch: handle };
