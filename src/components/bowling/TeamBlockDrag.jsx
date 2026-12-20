import React, { useRef, useState } from 'react';

// The team strip carries its whole block - bowlers and all - while it is lifted, so the lineup
// travels with the team instead of jumping into place the moment it is dropped
export default function TeamBlockDrag({ teamIndex, onSwapTeams, children }) {
  const drag = useRef(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const move = (event) => {
    if (!drag.current) return;
    setOffset(event.clientY - drag.current.startY);
  };

  const finish = (event) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
    const info = drag.current;
    drag.current = null;
    setDragging(false);
    setOffset(0);
    if (!info) return;

    // Whichever team block the lifted block is sitting over takes its place
    const own = info.rects[info.from];
    const center = own.top + (event.clientY - info.startY) + own.height / 2;
    let target = info.from;
    info.rects.forEach((rect, index) => {
      if (index !== info.from && center >= rect.top && center <= rect.bottom) target = index;
    });
    if (target !== info.from) onSwapTeams?.(info.from, target);
  };

  const startDrag = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const rects = Array.from(document.querySelectorAll('[data-team-block]'))
      .map((el) => el.getBoundingClientRect());
    drag.current = { startY: event.clientY, from: teamIndex, rects };
    setDragging(true);
    setOffset(0);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  return (
    <div
      data-team-block={teamIndex}
      style={{
        position: 'relative',
        zIndex: dragging ? 30 : undefined,
        transform: offset ? `translateY(${offset}px)` : undefined,
        boxShadow: dragging ? '0 14px 30px rgba(15, 23, 42, 0.25)' : undefined
      }}
    >
      {children({ gripProps: { onPointerDown: startDrag, style: { touchAction: 'none' } } })}
    </div>
  );
}
