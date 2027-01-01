import { boards } from './boards.js?v=0.7.2';
import { actions } from './engine.js?v=0.7.2';
import { mountDrag } from './drag.js?v=0.7.2';

const geometry = new Map();
function layout(b) {
  if (geometry.has(b)) return geometry.get(b);
  const pts = b.points.slice(1);
  const axes = [0, 1].map((k) => pts.map((p) => p[k]));
  const span = Math.max(...axes.map((values) => Math.max(...values) - Math.min(...values)));
  const center = axes.map((values) => (Math.max(...values) + Math.min(...values)) / 2);
  const scale = b.ids.length > 24 ? 88 : b.ids.length === 9 ? 80 : 85;
  const xy = [null, ...pts.map((p) => p.map((x, k) => 50 + ((x - center[k]) * scale) / span))];
  const distance = (i, j) => Math.hypot(xy[i][0] - xy[j][0], xy[i][1] - xy[j][1]);
  // Keep the stones uniform, but give each point as much touch space as
  // its own neighbours allow, especially outside the innermost pentagon.
  const targets = b.ids.map((i) => Math.min(100 - scale, ...b.ids.filter((j) => i !== j).map((j) => distance(i, j))));
  const gap = Math.min(...targets);
  const diameter = gap * (gap < 11 ? 0.86 : 0.76);
  const line = (indices) => 'M' + indices.map((i) => xy[i].join(',')).join('L');
  const path = b.edges.map(line).join('');
  const drawing =
    '<svg class="paths" viewBox="0 0 100 100" aria-hidden="true">' +
    '<rect x="2" y="2" width="96" height="96" rx="1" class="inlay"/>' +
    '<path d="' +
    path +
    '" class="glint" transform="translate(0 .28)"/>' +
    '<path d="' +
    path +
    '"/><path class="mill"/></svg>';
  const grid = { drawing, xy, line, targets, diameter };
  geometry.set(b, grid);
  return grid;
}

function position(el, grid, i) {
  el.style.left = grid.xy[i][0] + '%';
  el.style.top = grid.xy[i][1] + '%';
}
export function diagram(b, white = [], black = [], mill = [], move = []) {
  const box = document.createElement('span'),
    g = layout(b);
  box.className = 'wood diagram';
  box.style.setProperty('--diameter', g.diameter + '%');
  box.innerHTML = g.drawing;
  if (mill.length) box.querySelector('.mill').setAttribute('d', g.line(mill));
  for (const i of b.ids) {
    const point = document.createElement('span');
    point.className = 'spot';
    position(point, g, i);
    point.dataset.p = white.includes(i) ? 1 : black.includes(i) ? 2 : 0;
    if (move.includes(i)) point.dataset.hint = '';
    box.append(point);
  }
  return box;
}

export function mountBoard(host, select, drop) {
  const updateDrag = mountDrag(host, drop);
  let board,
    grid,
    focus = 1;
  function build(b) {
    board = b;
    grid = layout(b);
    host.style.setProperty('--stone', grid.diameter + 'cqi');
    host.style.setProperty('--index', Math.min(4, grid.diameter * 0.54) + 'cqi');
    host.style.setProperty('--badge', Math.min(9, grid.diameter * 0.89) + 'cqi');
    host.innerHTML = grid.drawing;
    focus = 1;
    for (const i of b.ids) {
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.id = i;
      el.style.setProperty('--gap', grid.targets[i - 1] + '%');
      position(el, grid, i);
      el.innerHTML = '<span class="spot"></span><span class="number"></span>';
      el.onclick = () => select(i);
      el.onfocus = () => {
        focus = i;
        for (const btn of host.querySelectorAll('button')) btn.tabIndex = btn === el ? 0 : -1;
      };
      el.onkeydown = (e) => {
        const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (e.key === 'Escape') select(0);
        if (!dir) return;
        e.preventDefault();
        let best = Infinity,
          next;
        for (const j of b.ids) {
          const x = grid.xy[j][0] - grid.xy[i][0],
            y = grid.xy[j][1] - grid.xy[i][1];
          const forward = x * dir[0] + y * dir[1],
            side = Math.abs(x * dir[1] - y * dir[0]);
          const score = forward + side * 2;
          if (forward > 0.01 && score < best) {
            best = score;
            next = j;
          }
        }
        if (next) host.querySelector('[data-id="' + next + '"]').focus({ preventScroll: true });
      };
      host.append(el);
    }
  }
  return (s, selected, human, prefs, t, lastComputer, animate) => {
    const b = boards[s.variant];
    if (b !== board) build(b);
    const legal = new Set();
    const moves = new Map();
    if (s.turn === human)
      for (const { from, to } of actions(s)) {
        if (!from || from === selected) legal.add(to);
        if (from) {
          legal.add(from);
          if (!moves.has(from)) moves.set(from, new Set());
          moves.get(from).add(to);
        }
      }
    if (s.reserve[human] && !s.pending && s.turn === human && !s.result) moves.set(0, legal);
    updateDrag(moves, prefs.hints);
    const last = s.last;
    host.querySelector('.mill').setAttribute('d', last?.mills.map(grid.line).join('') || '');
    for (const el of host.querySelectorAll('button')) {
      const i = +el.dataset.id,
        p = s.cells[i],
        spot = el.firstChild;
      el.tabIndex = i === focus ? 0 : -1;
      el.toggleAttribute('data-legal', legal.has(i));
      el.toggleAttribute('data-movable', moves.has(i));
      el.setAttribute('aria-disabled', String(!legal.has(i)));
      el.setAttribute('aria-pressed', String(selected === i));
      el.toggleAttribute('data-last', prefs.last && lastComputer?.to === i && p === lastComputer.p);
      el.toggleAttribute('data-origin', prefs.last && lastComputer?.from === i && !p);
      spot.toggleAttribute('data-hint', legal.has(i) && (s.pending || (prefs.hints && selected && !p)));
      spot.dataset.p = p;
      el.lastChild.textContent = prefs.numbers ? i : '';
      el.setAttribute(
        'aria-label',
        [
          t.point + ' ' + i,
          t[['empty', 'white', 'black'][p]],
          legal.has(i) ? t.legal : '',
          el.hasAttribute('data-last') ? t.last : '',
        ]
          .filter(Boolean)
          .join(' · '),
      );
    }
    if (!animate || !prefs.motion || !last || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const removal = last.taken.at(-1),
      i = removal || last.to;
    const target = host.querySelector('[data-id="' + i + '"] .spot');
    const opts = { duration: 200, easing: 'ease-out' };
    if (removal) {
      const ghost = target.cloneNode(false);
      ghost.dataset.p = 3 - last.p;
      target.parentElement.append(ghost);
      ghost
        .animate([{ opacity: 1 }, { opacity: 0, scale: '.4' }], opts)
        .finished.finally(() => ghost.remove());
    } else {
      const [x, y] = grid.xy[last.from || i].map((v, k) => ((v - grid.xy[i][k]) * host.clientWidth) / 100);
      target.animate(
        [
          { translate: x + 'px ' + y + 'px', scale: last.from ? '1' : '.55' },
          { translate: '0px 0px', scale: '1' },
        ],
        opts,
      );
    }
  };
}
