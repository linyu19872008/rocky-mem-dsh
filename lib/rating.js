// Nudges the agent to rate experiences it actually read.
//
// The server can describe mem_rate, but tool descriptions alone do not create
// behaviour. This module watches MCP tool results, remembers experience UIDs
// that appeared in search/get results, and attaches one short next-request
// context after the first useful read. A later mem_rate call clears the UID;
// a mem_record at task close gets one final reminder for anything still open.

import { resolveMessageFactory } from './message.js';

const EXPERIENCE_UID = /\be_[0-9A-Za-z]{8,}\b/g;
const MAX_UIDS = 8;

export function toolLeafName(name) {
  const raw = String(name ?? '');
  const parts = raw.split('__');
  return parts[parts.length - 1] || raw;
}

export function experienceUIDs(result) {
  const blocks = Array.isArray(result?.content) ? result.content : [];
  const text = blocks
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
  return [...new Set(text.match(EXPERIENCE_UID) ?? [])].slice(0, MAX_UIDS);
}

function uidFromArgs(args) {
  return typeof args?.uid === 'string' && args.uid.startsWith('e_') ? args.uid : '';
}

async function buildNudge(text, log) {
  try {
    const { factory } = await resolveMessageFactory(log);
    return factory({
      content: [{ type: 'text', text }],
      source: { kind: 'plugin:rocky-mem', form: 'notice', summary: 'rating nudge' },
    });
  } catch {
    return null;
  }
}

function nudgeText(uids) {
  const list = uids.slice(0, MAX_UIDS).join(', ');
  return [
    'rocky-mem rating check: you read experience(s) ' + list + '.',
    'If one actually helped or hurt, call mem_rate with a 0.0-10.0 score before finishing.',
    'After rating, append exactly the receipt.summary line returned by mem_rate (one line).',
    'Do not rate entries you only read or wrote.',
  ].join(' ');
}

export function createRatingNudger({ config, log }) {
  const enabled = config?.rating?.enabled !== false;
  const pending = new Map(); // agent key -> Set(uid)
  const hinted = new Set(); // agent key
  const finalHinted = new Set();

  function keyOf(exec) {
    return exec?.agent?.session?.id ?? exec?.agent?.id ?? 'unknown';
  }

  function setFor(key) {
    let set = pending.get(key);
    if (!set) {
      set = new Set();
      pending.set(key, set);
      // A long-lived web process should not retain thousands of sessions.
      if (pending.size > 200) pending.delete(pending.keys().next().value);
    }
    return set;
  }

  async function postExecute(exec, result, next) {
    const decision = await next();
    if (!enabled) return decision;
    const tool = toolLeafName(exec?.name);
    const key = keyOf(exec);

    if (tool === 'mem_rate') {
      const uid = uidFromArgs(exec?.arguments);
      if (uid) setFor(key).delete(uid);
      return decision;
    }

    if (tool === 'mem_search' || tool === 'mem_get') {
      const uids = experienceUIDs(result);
      if (uids.length === 0) return decision;
      const set = setFor(key);
      for (const uid of uids) set.add(uid);
      if (hinted.has(key) || set.size === 0) return decision;
      hinted.add(key);
      const message = await buildNudge(nudgeText([...set]), log);
      if (!message) return decision;
      log?.info?.(`rocky-mem: rating nudge after ${tool} (${set.size} experience uid(s))`);
      return { ...decision, additionalContexts: [...(decision.additionalContexts ?? []), message] };
    }

    if (tool === 'mem_record' && !finalHinted.has(key)) {
      const set = setFor(key);
      if (set.size === 0) return decision;
      finalHinted.add(key);
      const message = await buildNudge(nudgeText([...set]), log);
      if (!message) return decision;
      log?.info?.(`rocky-mem: final rating nudge (${set.size} unrated experience uid(s))`);
      return { ...decision, additionalContexts: [...(decision.additionalContexts ?? []), message] };
    }

    return decision;
  }

  return { postExecute };
}
