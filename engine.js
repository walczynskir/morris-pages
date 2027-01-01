import { boards } from './boards.js?v=0.6.4';
export { drawBy } from './boards.js?v=0.6.4';

export function initial(variant = 'classic', turn = 1) {
  const { ids, pieces } = boards[variant];
  if (![1, 2].includes(turn)) throw Error('Invalid starting side');
  return {
    variant,
    turn,
    cells: Array(ids.length + 1).fill(0),
    reserve: [0, pieces, pieces],
    count: [0, 0, 0],
    pending: 0,
    last: null,
    result: null,
    repetitions: {},
    quiet: 0,
  };
}

export function phase(s, p = s.turn) {
  const rules = boards[s.variant].rules;
  if (s.result) return 'finished';
  if (s.pending && p === s.turn) return 'capture';
  if (rules.place(s, p)) return 'place';
  return rules.fly(s, p) ? 'fly' : 'slide';
}

// Every legal action has a target. A zero source denotes placement or removal.
export function* actions(s) {
  if (s.result) return;
  const { ids, rules } = boards[s.variant];
  const mode = phase(s);
  if (mode === 'capture' || mode === 'place') {
    for (const to of ids) {
      if (mode === 'capture' ? rules.canTake(s, to) : !s.cells[to]) yield { from: 0, to };
    }
    return;
  }
  for (const from of ids) {
    if (s.cells[from] !== s.turn) continue;
    for (const to of rules.destinations(s, from, mode === 'fly')) {
      if (!s.cells[to]) yield { from, to };
    }
  }
}

export const position = (s) => [s.turn, s.reserve[1], s.reserve[2], s.cells.join('')].join('/');

function complete(s, rules) {
  if (s.last.from && !s.last.taken.length) s.quiet++;
  s.turn = 3 - s.turn;
  if (actions(s).next().done) {
    s.result = { winner: 3 - s.turn, reason: 'blocked' };
    return;
  }
  if (s.reserve[1] || s.reserve[2]) return;
  // A capture makes all earlier positions unreachable.
  const key = position(s);
  const visits = (s.repetitions[key] || 0) + 1;
  s.repetitions = { ...s.repetitions, [key]: visits };
  const reason = rules.draw?.(s, visits);
  if (reason) s.result = { winner: 0, reason };
}

export function play(state, action) {
  const { from = 0, to } = action;
  if (!Array.from(actions(state)).some((a) => a.from === from && a.to === to))
    throw new RangeError('Illegal action');
  return advance(state, { from, to });
}

// For search and replay of validated actions. No mutation of ancestor states.
export function advance(state, { from, to }) {
  const { turn: p, variant } = state,
    enemy = 3 - p;
  const { rules, through } = boards[variant];
  const s = {
    ...state,
    cells: state.cells.slice(),
    count: state.count.slice(),
    reserve: state.reserve.slice(),
  };
  if (s.pending) {
    s.cells[to] = 0;
    s.count[enemy]--;
    s.pending--;
    s.quiet = 0;
    s.repetitions = {};
    s.last = { ...s.last, taken: [...s.last.taken, to] };
    if (rules.defeated(s, enemy)) {
      s.pending = 0;
      s.result = { winner: p, reason: 'material' };
      return s;
    }
  } else {
    if (from) {
      s.cells[from] = 0;
    } else {
      s.reserve[p]--;
      s.count[p]++;
    }
    s.cells[to] = p;
    const mills = through[to].filter((line) => line.every((i) => s.cells[i] === p));
    s.last = { p, from, to, mills, taken: [], phase: phase(state) };
    if (rules.firstMill && mills.length) {
      s.result = { winner: p, reason: 'mill' };
      return s;
    }
    s.pending = Math.min(s.count[enemy], rules.captures(mills));
  }
  if (!s.pending) complete(s, rules);
  return s;
}
