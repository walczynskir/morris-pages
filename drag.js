// Drag feedback is temporary. Only a legal release goes through the match controller.
export function mountDrag(host, drop) {
  const board = host.closest('#board');
  let drag, moves, hints;
  let suppressClick = false;

  function cancel() {
    if (!drag) return;
    const { source, piece, id, target } = drag;
    drag = null;
    suppressClick = true;
    if (source.hasPointerCapture(id)) source.releasePointerCapture(id);
    source.removeAttribute('data-lifted');
    piece.style.removeProperty('translate');
    piece.style.removeProperty('scale');
    piece.removeAttribute('data-preview');
    target?.removeAttribute('data-drop');
    host.removeAttribute('data-dragging');
    for (const el of host.querySelectorAll('[data-choice]')) el.removeAttribute('data-choice');
  }

  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { source, piece, from, x, y, destinations } = drag;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    if (!drag.active) {
      // Allow a little finger movement on a tap.
      if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 7 : 4)) return;
      drag.active = true;
      const rect = source.getBoundingClientRect();
      drag.cx = rect.x + rect.width / 2;
      drag.cy = rect.y + rect.height / 2;
      if (!from) piece.style.scale = host.querySelector('.spot').getBoundingClientRect().width / rect.width;
      host.setAttribute('data-dragging', '');
      source.setAttribute('data-lifted', '');
      if (hints)
        for (const el of host.querySelectorAll('button'))
          el.toggleAttribute('data-choice', destinations.has(+el.dataset.id));
    }
    // Pointer capture keeps events on the source, even outside the board.
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('button[data-id]');
    const target = hit && host.contains(hit) && destinations.has(+hit.dataset.id) ? hit : null;
    if (drag.target !== target) {
      drag.target?.removeAttribute('data-drop');
      drag.target = target;
      target?.setAttribute('data-drop', '');
      piece.dataset.preview = target?.lastChild.textContent || '';
      // Snap to the intersection while the pointer is inside its hit area.
      if (target) {
        const b = target.getBoundingClientRect();
        piece.style.translate = (b.x + b.width / 2 - drag.cx) + 'px ' + (b.y + b.height / 2 - drag.cy) + 'px';
      }
    }
    if (!target) piece.style.translate = (e.clientX - drag.cx) + 'px ' + (e.clientY - drag.cy) + 'px';
  }

  board.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    suppressClick = false;
    const source = e.target.closest('#points button[data-movable], #seats .chip[data-reserve]');
    if (!source) return;
    const from = Number(source.dataset.id || 0);
    if (!moves.has(from)) return;
    const piece = from ? source.firstChild : source;
    const id = e.pointerId;
    source.setPointerCapture(id);
    drag = { id, source, piece, from, x: e.clientX, y: e.clientY, destinations: moves.get(from) };
  });
  board.addEventListener('pointermove', move);
  board.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    move(e);
    if (!drag.active) {
      drag = null;
      return;
    }
    const { from, target } = drag;
    cancel();
    if (target && !document.querySelector('dialog[open]')) drop(from, +target.dataset.id);
  });
  // Some browsers send a click to the captured button after release.
  host.addEventListener('click', (e) => {
    if (suppressClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  for (const type of ['pointercancel', 'lostpointercapture'])
    board.addEventListener(type, (e) => {
      if (drag?.id === e.pointerId) cancel();
    });
  document.addEventListener('keydown', (e) => {
    if (drag && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  }, true);
  window.addEventListener('blur', cancel);
  window.addEventListener('resize', cancel);
  window.addEventListener('scroll', cancel);
  document.addEventListener('visibilitychange', cancel);
  return (destinations, showHints) => {
    cancel();
    moves = destinations;
    hints = showHints;
  };
}
