import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handle } from '../api/sync';

let db: DatabaseSync;

// Answers like Turso's HTTP API, on a real SQLite database in memory.
function execute({ sql, args = [] }: { sql: string; args?: { value: string }[] }) {
  const statement = db.prepare(sql);
  const values = args.map((a) => a.value);
  if (/^SELECT/.test(sql)) {
    const rows = statement.all(...values).map((row) => Object.values(row).map((value) => ({ value: String(value) })));
    return { rows, affected_row_count: 0 };
  }
  return { rows: [], affected_row_count: Number(statement.run(...values).changes) };
}

function batch(steps: { stmt: { sql: string }; condition?: any }[]) {
  const step_results: any[] = [];
  const step_errors: any[] = [];
  const holds = (c: any): boolean => (!c ? true : c.type === 'not' ? !holds(c.cond) : !!step_results[c.step]);
  for (const { stmt, condition } of steps) {
    let result = null;
    let error = null;
    if (holds(condition)) {
      try {
        result = execute(stmt);
      } catch (err) {
        error = { message: String(err) };
      }
    }
    step_results.push(result);
    step_errors.push(error);
  }
  return { step_results, step_errors };
}

const call = (method: string, body?: unknown, password = 'test-password', ip = '1.1.1.1') =>
  handle(
    new Request('https://x/api/sync', {
      method,
      headers: { authorization: `Bearer ${password}`, 'x-real-ip': ip },
      body: body && JSON.stringify(body),
    })
  );
const read = async () => (await call('GET')).json();

describe('sync function', () => {
  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    vi.stubEnv('TURSO_DATABASE_URL', 'libsql://db.example');
    vi.stubEnv('TURSO_AUTH_TOKEN', 'test-token');
    vi.stubEnv('SYNC_PASSWORD', 'test-password');
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      const { requests } = JSON.parse(String(init.body));
      const results = requests.map((r: any) => ({
        type: 'ok',
        response: { result: r.type === 'execute' ? execute(r.stmt) : r.type === 'batch' ? batch(r.batch.steps) : undefined },
      }));
      return new Response(JSON.stringify({ results }));
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('refuses to work unconfigured or with a wrong password', async () => {
    expect((await call('GET', undefined, 'nope')).status).toBe(401);
    vi.stubEnv('SYNC_PASSWORD', '');
    expect((await call('GET')).status).toBe(503);
  });

  it('refuses an upload worked out from data that has changed since', async () => {
    const { version } = await read();
    expect((await call('PUT', { data: { list: 'pc' }, version })).status).toBe(200);
    expect((await call('PUT', { data: { list: 'laptop', other: 'x' }, version })).status).toBe(409);
    expect((await read()).data).toEqual({ list: 'pc' });

    const fresh = await read();
    expect((await call('PUT', { data: { list: null, other: 'y' }, version: fresh.version })).status).toBe(200);
    expect((await read()).data).toEqual({ other: 'y' });
  });

  it('still accepts a page that sends no version, and saves all or nothing', async () => {
    expect((await call('PUT', { data: { a: '1' } })).status).toBe(200);
    expect((await call('PUT', { data: { b: '2', c: {} } })).status).toBe(502);
    expect((await read()).data).toEqual({ a: '1' });
  });

  it('makes an address wait after ten wrong passwords, and only that one', async () => {
    for (let i = 0; i < 10; i++) expect((await call('GET', undefined, 'nope')).status).toBe(401);
    expect((await call('GET')).status).toBe(429);
    expect((await call('GET', undefined, 'test-password', '2.2.2.2')).status).toBe(200);
    vi.useFakeTimers({ now: Date.now() + 16 * 60 * 1000 });
    expect((await call('GET')).status).toBe(200);
    vi.useRealTimers();
  });
});
