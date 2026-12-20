import { describe, expect, it, vi } from 'vitest';
import { handle } from '../api/sync';

describe('sync function', () => {
  it('refuses to work unconfigured or with a wrong password', async () => {
    vi.unstubAllEnvs();
    const request = new Request('https://x/api/sync', { headers: { authorization: 'Bearer nope' } });
    expect((await handle(request)).status).toBe(503);
    vi.stubEnv('TURSO_DATABASE_URL', 'libsql://db.example');
    vi.stubEnv('TURSO_AUTH_TOKEN', 'test-token');
    vi.stubEnv('SYNC_PASSWORD', 'test-password');
    expect((await handle(request)).status).toBe(401);
    vi.unstubAllEnvs();
  });
});
