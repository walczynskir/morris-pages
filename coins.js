import { achievements, record } from './session.js?v=0.6.2';

// Store only IDs alongside the first result, in the same localStorage write.
// An interrupted handoff can be retried even if the player already moved on.
export function finishAction(data, game) {
  const next = record(data, game);
  if (next === data) return next;
  return { ...next, pendingGC: [...(data.pendingGC ?? []), data.match.id] };
}

export function submitPending(data, coins) {
  for (const id of data.pendingGC ?? []) {
    const row = data.results[id];
    if (!row || row.reason === 'replaced') continue;
    coins.submit(id, { result: 'natural', variant: row.variant, outcome: row.outcome });
  }
}

export function acknowledge(data, ids) {
  if (!data.pendingGC?.length) return data;
  const pendingGC = data.pendingGC.filter((id) => !ids.includes(id));
  if (pendingGC.length === data.pendingGC.length) return data;
  const next = { ...data, pendingGC };
  if (!pendingGC.length) delete next.pendingGC;
  return next;
}

// Paid access comes from IndexedDB. Never add it to portable achievement IDs.
export function visibleRewards(data, purchased) {
  const list = achievements(data);
  if (purchased) list.find((r) => r.id === 'starry-sky').available = true;
  return list;
}
export function portablePreferences(data) {
  if (data.preferences.theme === 'starry-sky' && !data.unlocked.includes('starry-sky'))
    return { ...data.preferences, theme: 'classic' };
  return data.preferences;
}
