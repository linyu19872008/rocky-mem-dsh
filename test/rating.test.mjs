import test from 'node:test';
import assert from 'node:assert/strict';

import { createRatingNudger, experienceUIDs, toolLeafName } from '../lib/rating.js';

const config = { rating: { enabled: true } };
const log = { info() {}, warn() {}, debug() {} };
const next = async () => ({ kind: 'accept' });

function exec(name, uid) {
  return {
    name,
    arguments: uid ? { uid } : {},
    agent: { session: { id: 'rating-session' } },
  };
}

function resultWith(...uids) {
  return { content: [{ type: 'text', text: JSON.stringify({ uids }) }] };
}

test('tool names and UID extraction are MCP-prefix compatible', () => {
  assert.equal(toolLeafName('mcp__rockymem__mem_get'), 'mem_get');
  assert.deepEqual(experienceUIDs(resultWith('e_0123456789', 'm_ignored')), ['e_0123456789']);
});

test('first experience read adds one rating nudge', async () => {
  const nudger = createRatingNudger({ config, log });
  const first = await nudger.postExecute(
    exec('mcp__rockymem__mem_get', 'e_0123456789'),
    resultWith('e_0123456789'),
    next,
  );
  assert.equal(first.additionalContexts.length, 1);
  assert.match(first.additionalContexts[0].content[0].text, /mem_rate/);
  assert.match(first.additionalContexts[0].content[0].text, /receipt\.summary/);

  const second = await nudger.postExecute(
    exec('mcp__rockymem__mem_search'),
    resultWith('e_0123456789', 'e_9876543210'),
    next,
  );
  assert.equal(second.additionalContexts, undefined);
});

test('mem_rate clears the pending UID, so mem_record stays quiet', async () => {
  const nudger = createRatingNudger({ config, log });
  await nudger.postExecute(
    exec('mcp__rockymem__mem_get', 'e_0123456789'),
    resultWith('e_0123456789'),
    next,
  );
  await nudger.postExecute(exec('mcp__rockymem__mem_rate', 'e_0123456789'), resultWith(), next);
  const recorded = await nudger.postExecute(exec('mcp__rockymem__mem_record'), resultWith(), next);
  assert.equal(recorded.additionalContexts, undefined);
});

test('mem_record gives one final nudge for an unrated read', async () => {
  const nudger = createRatingNudger({ config, log });
  await nudger.postExecute(
    exec('mcp__rockymem__mem_get', 'e_0123456789'),
    resultWith('e_0123456789'),
    next,
  );
  const first = await nudger.postExecute(exec('mcp__rockymem__mem_record'), resultWith(), next);
  const second = await nudger.postExecute(exec('mcp__rockymem__mem_record'), resultWith(), next);
  assert.equal(first.additionalContexts.length, 1);
  assert.equal(second.additionalContexts, undefined);
});

test('rating nudge can be disabled', async () => {
  const nudger = createRatingNudger({ config: { rating: { enabled: false } }, log });
  const out = await nudger.postExecute(
    exec('mcp__rockymem__mem_get', 'e_0123456789'),
    resultWith('e_0123456789'),
    next,
  );
  assert.equal(out.additionalContexts, undefined);
});
