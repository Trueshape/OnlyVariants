// Vercel function: keeps the owner's lists in a Turso database. Every request
// needs the sync password; the database token never leaves the server.
import { createHash, timingSafeEqual } from 'node:crypto';

// One owner today. The column is there so more people could be added without
// moving these rows.
const OWNER = 'me';
// The local app runs on this origin and talks to the online function.
const ORIGINS = ['http://localhost:5181'];

type Arg = { type: 'text'; value: string };
type Statement = { sql: string; args?: Arg[] };

const text = (value: string): Arg => ({ type: 'text', value });
const digest = (s: string) => createHash('sha256').update(s).digest();

async function run(statements: Statement[]) {
  const url = process.env.TURSO_DATABASE_URL!.replace(/^libsql:/, 'https:');
  const response = await fetch(`${url}/v2/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.TURSO_AUTH_TOKEN}` },
    body: JSON.stringify({
      requests: [
        ...statements.map((stmt) => ({ type: 'execute', stmt })),
        { type: 'close' },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Turso answered ${response.status}`);
  const { results } = (await response.json()) as { results: any[] };
  if (results.some((r) => r.type === 'error')) throw new Error('Turso query failed');
  return results;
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
  const given = request.headers.get('authorization') ?? '';
  if (!timingSafeEqual(digest(given), digest(`Bearer ${encodeURIComponent(SYNC_PASSWORD)}`))) {
    return reply(401);
  }

  const table: Statement = {
    sql: 'CREATE TABLE IF NOT EXISTS kv (owner TEXT, key TEXT, value TEXT NOT NULL, PRIMARY KEY (owner, key))',
  };

  try {
    if (request.method === 'GET') {
      const results = await run([
        table,
        { sql: 'SELECT key, value FROM kv WHERE owner = ?', args: [text(OWNER)] },
      ]);
      const rows: { value: string }[][] = results[1].response.result.rows;
      return reply(200, { data: Object.fromEntries(rows.map(([k, v]) => [k.value, v.value])) });
    }
    if (request.method === 'PUT') {
      // A null value removes the key (a deleted list).
      const { data } = (await request.json()) as { data: Record<string, string | null> };
      await run([
        table,
        ...Object.entries(data).map(([key, value]) =>
          value === null
            ? { sql: 'DELETE FROM kv WHERE owner = ? AND key = ?', args: [text(OWNER), text(key)] }
            : {
                sql: 'INSERT INTO kv (owner, key, value) VALUES (?, ?, ?) ON CONFLICT (owner, key) DO UPDATE SET value = excluded.value',
                args: [text(OWNER), text(key), text(value)],
              }
        ),
      ]);
      return reply(200, {});
    }
    return reply(405);
  } catch {
    return reply(502);
  }
}

export default { fetch: handle };
