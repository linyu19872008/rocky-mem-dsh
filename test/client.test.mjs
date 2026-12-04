import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RockyClient } from '../lib/client.js';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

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
    assert.equal(seen.init.headers['x-rocky-surface'], 'http');
    assert.equal(seen.init.headers['x-rocky-client-version'], pkg.version);
    assert.equal(seen.init.headers['x-rocky-tool'], 'mem_context');

    await client.search({ query: 'q', cwd: '/tmp', budgetTokens: 10, timeoutMs: 1000, sessionId: 'session-b' });
    assert.equal(seen.init.headers['x-rocky-agent'], 'dsh');
    assert.equal(seen.init.headers['x-rocky-session'], 'session-b');
    assert.equal(seen.init.headers['x-rocky-surface'], 'http');
    assert.equal(seen.init.headers['x-rocky-client-version'], pkg.version);
    assert.equal(seen.init.headers['x-rocky-tool'], 'mem_search');
  } finally {
    globalThis.fetch = realFetch;
  }
});
