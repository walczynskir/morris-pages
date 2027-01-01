import { boards } from './boards.js?v=0.6.5';
import { advance, actions, position } from './engine.js?v=0.6.5';

const win = 100000;
const profiles = {
  easy: { depth: 1, nodes: 400, ms: 90 },
  medium: { depth: 2, nodes: 5000, ms: 280 },
  hard: { depth: 6, nodes: 60000, ms: 950 },
};
export const levels = Object.keys(profiles);

function value(s, p) {
  const b = boards[s.variant],
    q = 3 - p;
  const flying = b.rules.fly(s, p),
    placing = b.rules.place(s, p);
  let score = 0,
    mobility = 0;
  const threats = new Set();
  for (const i of b.ids) {
    if (s.cells[i] !== p) continue;
    score += b.links[i].length * 2;
    for (const j of b.links[i]) if (!s.cells[j]) mobility++;
  }
  for (const line of b.mills) {
    let own = 0,
      empty;
    for (const i of line) {
      if (s.cells[i] === p) own++;
      if (!s.cells[i]) empty = i;
    }
    if (own === 3) {
      score += 24;
      // A piece shared by two mill lines can shuttle between them.
      for (const i of line)
        for (const j of b.links[i]) {
          if (
            !s.cells[j] &&
            b.through[j].some((m) => !m.includes(i) && m.every((k) => k === j || s.cells[k] === p))
          )
            score += 85;
        }
    } else if (own === 2 && empty) {
      score += 12;
      if (placing || flying || b.links[empty].some((i) => s.cells[i] === p && !line.includes(i))) {
        threats.add(empty);
        score += s.turn === p ? 95 : 44;
      }
    } else if (own === 1 && !line.some((i) => s.cells[i] === q)) score += 3;
  }
  return score + (threats.size > 1 ? 85 : 0) + (flying ? 40 : mobility * (placing ? 1 : 4));
}

function evaluate(s, side) {
  if (s.result) return !s.result.winner ? 0 : s.result.winner === side ? win : -win;
  const other = 3 - side;
  const material = (p) => s.count[p] + s.reserve[p] + (s.turn === p ? s.pending : 0);
  return 320 * (material(side) - material(other)) + value(s, side) - value(s, other);
}

function rank(s, a) {
  const b = boards[s.variant],
    { to, from } = a;
  let score = b.links[to].length;
  for (const line of b.through[to]) {
    const others = line.filter((i) => i !== to);
    const theirs = others.filter((i) => s.cells[i] === 3 - s.turn).length;
    if (s.pending) score += theirs === 1 ? 20 : theirs === 2 ? 10 : 0;
    else if (!line.includes(from) && others.every((i) => s.cells[i] === s.turn)) score += 1000;
    else if (theirs === 2) score += 100;
  }
  return score;
}

export function choose(state, level, options = {}) {
  if (state.result) return null;
  const { depth, nodes, ms } = { ...profiles[level], ...options };
  const end = performance.now() + ms,
    stop = Symbol(),
    side = state.turn;
  let visits = 0;
  const cache = new Map();
  function sorted(s) {
    return Array.from(actions(s), (action) => ({ action, score: rank(s, action) }))
      .sort((a, b) => b.score - a.score)
      .map((item) => item.action);
  }
  function search(s, d, alpha, beta) {
    if (++visits > nodes || (visits % 64 === 0 && performance.now() > end)) throw stop;
    if (s.result) return evaluate(s, side) * (1 + d / 100);
    if (!d && !s.pending) return evaluate(s, side);
    // Never cut a multi-capture turn in half. Cache exact values only.
    const key =
      d +
      '|' +
      s.pending +
      '|' +
      position(s) +
      (boards[s.variant].rules.draw ? JSON.stringify([s.quiet, s.repetitions]) : '');
    if (cache.has(key)) return cache.get(key);
    const maximize = s.turn === side;
    let best = maximize ? -Infinity : Infinity;
    const low = alpha,
      high = beta;
    for (const a of sorted(s)) {
      const child = advance(s, a);
      const score = search(child, child.turn === s.turn ? d : d - 1, alpha, beta);
      if (maximize) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, best);
      }
      if (beta <= alpha) break;
    }
    if (best > low && best < high) cache.set(key, best);
    return best;
  }
  const candidates = sorted(state);
  let answer = candidates[0];
  for (let d = 1; d <= depth; d++) {
    let best = -Infinity,
      next = answer;
    try {
      for (const a of candidates) {
        const child = advance(state, a);
        // Prefer a guaranteed immediate capture over a comparable delayed fork.
        const bonus = state.pending ? 0 : child.pending * 55;
        let score = search(child, child.turn === side ? d : d - 1, best - bonus, Infinity) + bonus;
        if (level === 'easy' && Math.abs(score) < win) score += (options.random ?? Math.random)() * 30;
        if (score > best) {
          next = a;
          best = score;
        }
      }
    } catch (e) {
      if (e === stop) break;
      throw e;
    }
    answer = next;
    candidates.unshift(...candidates.splice(candidates.indexOf(answer), 1));
    if (best >= win) break;
  }
  return answer;
}
