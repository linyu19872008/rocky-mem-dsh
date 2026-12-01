import test from 'node:test';
import assert from 'node:assert/strict';
import { RockyClient } from '../lib/client.js';

test('REST requests carry DSH agent and session headers', async () => {
  const realFetch = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, init) => {
    seen = { url, init };
    return new Response(JSON.stringify({ pack: 'ok', uids: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  try {
    const client = new RockyClient({ endpoint: 'http://127.0.0.1:7432', tokenFile: '' }, null);
    await client.context({ cwd: '/tmp', budgetTokens: 10, timeoutMs: 1000, sessionId: 'session-a' });
    assert.equal(seen.init.headers['x-rocky-agent'], 'dsh');
    assert.equal(seen.init.headers['x-rocky-session'], 'session-a');

    await client.search({ query: 'q', cwd: '/tmp', budgetTokens: 10, timeoutMs: 1000, sessionId: 'session-b' });
    assert.equal(seen.init.headers['x-rocky-agent'], 'dsh');
    assert.equal(seen.init.headers['x-rocky-session'], 'session-b');
  } finally {
    globalThis.fetch = realFetch;
  }
});
