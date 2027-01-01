import { initial, play } from './engine.js?v=0.7.1';

// The first example follows the supplied game. Each other example starts
// with alternating placements and shows a legal slide closing one mill.
const openings = {
  classic: [1, 4, 24, 11, 19, 5, 6, 2, 8, 10, 12, 7, 21, 20, 14, 20, 20, 15, 13, [15, 3], [20, 17], [14, 15]],
  extended: [20, 16, 5, 4, 2, 6, 24, 3, 10, 23, 13, 17, 12, 7, 21, 22, 14, 11, [13, 18]],
  small: [1, 4, 2, 9, 6, 7, [6, 3]],
  spiral: [8, 26, 5, 24, 19, 23, 22, 4, 17, 16, 29, 20, 1, 6, 3, 13, 21, 18, 27, 28, 14, 12, 9, 15, [9, 2]],
  hex: [2, 23, 15, 18, 8, 17, 28, 7, 32, 22, 6, 34, 1, 13, 27, 4, 12, 33, 10, 25, 21, 26, 19, 36, 20, 9, [2, 3]],
  pentagon: [1, 8, 16, 35, 15, 25, 20, 24, 13, 30, 22, 10, 29, 6, 21, 9, 26, 19, 12, 17, 34, 31, 27, 7, [16, 18]],
};

export function exampleMove(id) {
  const log = openings[id].map((m) => Array.isArray(m) ? { from: m[0], to: m[1] } : { from: 0, to: m });
  const move = log.pop();
  const before = log.reduce(play, initial(id));
  return { before, after: play(before, move), log, move };
}
