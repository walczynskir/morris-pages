// Figures 6 through 10. Each path is one drawn straight run, in point order.
// Where no numbering is printed we use reading order (top to bottom, then left).
export const corners = [
  [1, 4, 7],
  [3, 6, 9],
  [16, 19, 22],
  [18, 21, 24],
];

export const small = {
  pieces: 3,
  points: Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)]),
  lines: [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [1, 4, 7],
    [2, 5, 8],
    [3, 6, 9],
  ],
};

export const spiral = {
  pieces: 12,
  points: [
    [1, 0],
    [2, 1],
    [5, 1],
    [8, 1],
    [3, 2],
    [5, 2],
    [7, 2],
    [1, 3],
    [2, 3],
    [3, 3],
    [4, 3],
    [5, 3],
    [6, 3],
    [3, 4],
    [4, 4],
    [5, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [5, 5],
    [6, 5],
    [7, 5],
    [1, 6],
    [3, 6],
    [5, 6],
    [0, 7],
    [3, 7],
    [6, 7],
    [7, 8],
  ],
  lines: [
    [2, 3, 4],
    [5, 6, 7],
    [8, 9, 10],
    [11, 12, 13],
    [14, 15, 16],
    [17, 18, 19],
    [20, 21, 22],
    [23, 24, 25],
    [26, 27, 28],
    [1, 8, 23],
    [2, 9, 17],
    [5, 10, 14],
    [18, 24, 27],
    [11, 15, 19],
    [3, 6, 12],
    [16, 20, 25],
    [13, 21, 28],
    [7, 22, 29],
    [1, 2, 5],
    [4, 7, 13],
    [17, 23, 26],
    [25, 28, 29],
  ],
};

function midpoint(a, b) {
  return a.map((x, k) => (x + b[k]) / 2);
}
function polygon(n, r, start) {
  return Array.from({ length: n }, (_, i) => {
    const angle = start + (2 * Math.PI * i) / n;
    return [r * Math.cos(angle), r * Math.sin(angle)];
  });
}
function midpoints(points) {
  return points.map((a, i) => midpoint(a, points[(i + 1) % points.length]));
}
function ring(lines, vertices, mids) {
  vertices.forEach((v, i) => lines.push([v, mids[i], vertices[(i + 1) % vertices.length]]));
}

function hexagons() {
  const points = [],
    lines = [];
  const rings = [
    [1, 2, 3, 15, 21, 27, 36, 35, 34, 22, 16, 10],
    [4, 5, 6, 14, 20, 26, 33, 32, 31, 23, 17, 11],
    [7, 8, 9, 13, 19, 25, 30, 29, 28, 24, 18, 12],
  ];
  rings.forEach((ids, k) => {
    const vertices = polygon(6, 5 - 1.42 * k, (-2 * Math.PI) / 3),
      mids = midpoints(vertices);
    ids.forEach((id, i) => {
      points[id - 1] = (i % 2 ? mids : vertices)[i >> 1];
    });
    ring(
      lines,
      ids.filter((_, i) => !(i % 2)),
      ids.filter((_, i) => i % 2),
    );
  });
  for (let i = 1; i < 12; i += 2) lines.push(rings.map((ids) => ids[i]));
  return { pieces: 13, points, lines };
}
export const hex = hexagons();

function pentagons() {
  // Each of the next three pentagons joins the midpoints of the previous one.
  // The fifth is separate. Its midpoints lie on the five short radial links.
  const a = polygon(5, 1, -Math.PI / 2),
    b = midpoints(a),
    c = midpoints(b),
    d = midpoints(c),
    e = midpoints(d);
  const inner = polygon(5, 0.25, -Math.PI / 2 + Math.PI / 5),
    f = midpoints(inner);
  const points = [...a, ...b, ...c, ...d, ...e, ...inner, ...f].sort(([x, y], [u, v]) =>
    Math.abs(y - v) < 1e-8 ? x - u : y - v,
  );
  const ids = (list) => list.map((point) => points.indexOf(point) + 1);
  const lines = [];
  for (const [outer, middle] of [
    [a, b],
    [b, c],
    [c, d],
    [d, e],
    [inner, f],
  ])
    ring(lines, ids(outer), ids(middle));
  // Match by direction, independent of the starting vertex of each ring.
  const aligned = (v, ring) =>
    ring.find((u) => Math.abs(v[0] * u[1] - v[1] * u[0]) < 1e-8 && v[0] * u[0] + v[1] * u[1] > 0);
  for (const v of c) lines.push(ids([v, aligned(v, e), aligned(v, f)]));
  return { pieces: 12, points, lines };
}
export const pentagon = pentagons();
