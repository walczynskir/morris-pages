import { initial, play } from './engine.js?v=0.7.1';
import { boards } from './boards.js?v=0.7.1';
import { levels } from './computer.js?v=0.7.1';

export const key = 'morris-v1';
export const config = { variant: 'classic', level: 'medium', colour: 'white', starter: 'random' };
export const defaults = {
  language: 'pl',
  theme: 'classic',
  large: false,
  contrast: false,
  undoRedo: false,
  hints: true,
  last: true,
  motion: true,
  numbers: false,
  names: ['', ''],
  speed: 'normal',
  next: config,
};
export const colourChoices = ['white', 'black', 'random'];
const validNext = (c) =>
  !!c &&
  Object.hasOwn(boards, c.variant) &&
  levels.includes(c.level) &&
  colourChoices.includes(c.colour) &&
  ['random', 'you', 'cpu'].includes(c.starter);
export const validConfig = (c) => validNext(c) && c.colour !== 'random';
export const human = (c) => (c.colour === 'white' ? 1 : 2);
export const validResults = (r) =>
  r &&
  typeof r === 'object' &&
  !Array.isArray(r) &&
  Object.entries(r).every(
    ([id, x]) =>
      /^[a-f0-9-]{36}$/.test(id) &&
      x &&
      Object.hasOwn(boards, x.variant) &&
      levels.includes(x.level) &&
      ['win', 'loss', 'draw'].includes(x.outcome) &&
      ['replaced', 'blocked', 'mill', 'material', 'repeat', 'quiet'].includes(x.reason) &&
      (x.reason !== 'replaced' || x.outcome === 'loss') &&
      typeof x.double === 'boolean' &&
      typeof x.flight === 'boolean',
  );

// Local Wi-Fi previews may run outside a secure context.
function gameId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (n, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0'),
  ).join('');
}
export function match(options, random = Math.random) {
  // The preference can be random. A saved match always has a concrete side.
  if (options.colour === 'random') options = { ...options, colour: random() < 0.5 ? 'white' : 'black' };
  const turn =
    options.starter === 'random'
      ? random() < 0.5
        ? 1
        : 2
      : options.starter === 'you'
        ? human(options)
        : 3 - human(options);
  return { id: gameId(), options, turn, rulesVersion: 2, started: false, log: [], history: {} };
}
export function replay(m, log = m.log) {
  let state = initial(m.options.variant, m.turn),
    lastComputer = null;
  const moves = [];
  let legacyDraw = null;
  for (const a of log) {
    // Pre-0.4 games could continue beyond a draw. Keep the whole log and
    // honour a crossed threshold only if no subsequent capture reset it.
    if (!m.rulesVersion && state.result?.winner === 0) {
      legacyDraw ??= state.result;
      state.result = null;
    }
    const capture = state.pending;
    state = play(state, a);
    if (capture) {
      moves.pop();
      legacyDraw = null;
    }
    moves.push(state.last);
    if (state.last.p !== human(m.options)) lastComputer = state.last;
  }
  if (legacyDraw && !state.pending && !state.result) state.result = legacyDraw;
  return { state, moves, lastComputer };
}
export function record(data, game, abandon = false) {
  const { id, options, started } = data.match;
  const { state, moves } = game;
  if (Object.hasOwn(data.results, id) || !started || (!state.result && !abandon)) return data;
  const { variant, level } = options;
  const p = human(options),
    result = state.result || { winner: 3 - p, reason: 'replaced' };
  const outcome = result.winner === 0 ? 'draw' : result.winner === p ? 'win' : 'loss';
  const row = {
    variant,
    level,
    outcome,
    reason: result.reason,
    double: !abandon && moves.some((m) => m.p === p && m.mills.length >= 2),
    flight: outcome === 'win' && state.last?.phase === 'fly',
  };
  return { ...data, results: { ...data.results, [id]: row } };
}
export function restart(data, game, options, random = Math.random) {
  const next = { ...options, colour: data.preferences.next.colour };
  if (!validNext(next)) throw Error('Invalid match');
  return {
    ...record(data, game, true),
    preferences: { ...data.preferences, next },
    match: match(next, random),
  };
}
export function restore(raw) {
  if (raw === null) return { match: match(config), preferences: defaults, results: {}, unlocked: [] };
  const data = JSON.parse(raw);
  if (!validConfig(data.match.options) || !validNext(data.preferences.next) || !validResults(data.results))
    throw Error('Invalid save');
  if (data.pendingGC !== undefined && (!Array.isArray(data.pendingGC) ||
      !data.pendingGC.every((id) => typeof id === 'string' && Object.hasOwn(data.results, id))))
    throw Error('Invalid pending results');
  replay(data.match);
  return data;
}

export const themes = ['garden', 'tropics', 'beach', 'orange-grove', 'copper', 'starry-sky'];
// Preview progression. Keep earned IDs even if later releases adjust the targets.
export function achievements(data) {
  const rows = Object.values(data.results),
    wins = rows.filter((x) => x.outcome === 'win');
  const variants = new Set(wins.map((x) => x.variant)).size;
  const counts = [
    wins.length,
    rows.filter((x) => x.double).length,
    wins.filter((x) => x.reason === 'blocked').length,
    wins.filter((x) => x.flight).length,
    variants,
    variants,
  ];
  return themes.map((id, i) => {
    const goal = [1, 1, 1, 1, 3, 6][i],
      count = counts[i];
    return { id, goal, count, available: count >= goal || data.unlocked.includes(id) };
  });
}
export function merge(data, { preferences, progress }) {
  const unlocked = [...new Set([...data.unlocked, ...progress.unlocked])];
  return { ...data, preferences, unlocked, results: { ...progress.results, ...data.results } };
}
export function schema(languages) {
  const bool = (v) => typeof v === 'boolean';
  return {
    game: 'morris',
    languages,
    options: {
      next: validNext,
      hints: bool,
      last: bool,
      motion: bool,
      numbers: bool,
      undoRedo: bool,
      speed: (v) => ['slow', 'normal', 'fast'].includes(v),
      names: (v) =>
        Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'string' && n.length <= 16),
    },
    validProgress: (p) =>
      p &&
      validResults(p.results) &&
      Array.isArray(p.unlocked) &&
      p.unlocked.every((t) => themes.includes(t)),
  };
}
