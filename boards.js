import { corners, small, spiral, hex, pentagon } from './layouts.js?v=0.6.3';

// The point number is the index in all arrays. Index zero is never playable.
export function board(id, pieces, points, lines, rules = {}) {
  const ids = points.map((_, i) => i + 1);
  const links = [[], ...ids.map(() => [])];
  const through = [[], ...ids.map(() => [])];
  const edges = [];
  for (const line of lines) {
    for (const [i, a] of line.entries()) {
      if (line.length === 3) through[a].push(line);
      const b = line[i + 1];
      if (!b || links[a].includes(b)) continue;
      links[a].push(b);
      links[b].push(a);
      edges.push([a, b]);
    }
  }
  return {
    id,
    pieces,
    ids,
    points: [null, ...points],
    lines,
    links,
    edges,
    through,
    mills: lines.filter((line) => line.length === 3),
    rules: {
      place: (s, p) => s.reserve[p] > 0,
      fly: (s, p) => !s.reserve[1] && !s.reserve[2] && s.count[p] === 3,
      destinations: (s, from, flying) => (flying ? ids : links[from]),
      canTake: (s, point) => s.cells[point] === 3 - s.turn,
      captures: (mills) => mills.length,
      defeated: (s, p) => !s.reserve[p] && s.count[p] < 3,
      firstMill: false,
      draw: null,
      ...rules,
    },
  };
}

const square = [
  [0, 0],
  [3, 0],
  [6, 0],
  [1, 1],
  [3, 1],
  [5, 1],
  [2, 2],
  [3, 2],
  [4, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [2, 4],
  [3, 4],
  [4, 4],
  [1, 5],
  [3, 5],
  [5, 5],
  [0, 6],
  [3, 6],
  [6, 6],
];
const sides = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [10, 11, 12],
  [13, 14, 15],
  [16, 17, 18],
  [19, 20, 21],
  [22, 23, 24],
  [1, 10, 22],
  [4, 11, 19],
  [7, 12, 16],
  [2, 5, 8],
  [17, 20, 23],
  [9, 13, 18],
  [6, 14, 21],
  [3, 15, 24],
];
export const drawBy = (repeat, limit) => (s, visits) =>
  visits >= repeat ? 'repeat' : s.quiet >= limit ? 'quiet' : null;

const draw = drawBy(3, 100);
export const boards = {
  classic: board('classic', 9, square, sides, { draw }),
  extended: board('extended', 9, square, [...sides, ...corners], { draw }),
  small: board('small', small.pieces, small.points, small.lines, {
    firstMill: true,
    fly: () => false,
    captures: () => 0,
    draw,
  }),
  spiral: board('spiral', spiral.pieces, spiral.points, spiral.lines, { draw }),
  hex: board('hex', hex.pieces, hex.points, hex.lines, { draw }),
  pentagon: board('pentagon', pentagon.pieces, pentagon.points, pentagon.lines, { draw }),
};
