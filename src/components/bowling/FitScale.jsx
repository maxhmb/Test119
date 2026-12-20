import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Scales whatever it wraps to fill the box it is given, keeping its proportions. The board is
// laid out at its own natural size and shrunk or grown to the space, so the overlay fills a
// 16:9 broadcast without a single hand-tuned number.
//
// mode="width" only ever fits the width - what a phone needs, so the far frames shrink to the
// screen instead of running off the right edge.
export default function FitScale({
  children,
  maxScale = 8,
  mode = 'both',
  center = true,
  className = '',
  style,
  // Told the size the board really covers on screen, so whatever sits beside it can line its
  // edges up with the board's own
  onResize = null
}) {
  const hostRef = useRef(null);
  const innerRef = useRef(null);
  const [box, setBox] = useState({ scale: 1, width: 0, height: 0 });
  // What the last measure worked out. Scaling changes the box around the board, which makes the
  // browser lay the page out again, so a measure that keeps finding the same numbers would ask
  // for the same render over and over - the endless loop React stops at "maximum update depth".
  // Recording the result means a repeat finds nothing to change and simply leaves the page be.
  const seenRef = useRef({ scale: 1, width: 0, height: 0 });

  const measure = useCallback(() => {
    const host = hostRef.current;
    const inner = innerRef.current;
    if (!host || !inner) return;

    // offsetWidth/Height are the untransformed layout box, so measuring never feeds back into
    // the scale it just set. The board sits out of flow at its own natural width, so the box
    // around it can never squeeze it into a smaller number than it really needs.
    const width = Math.round(inner.offsetWidth);
    const height = Math.round(inner.offsetHeight);
    if (!width || !height) return;

    const hostWidth = Math.round(host.clientWidth);
    const hostHeight = mode === 'width' ? 0 : Math.round(host.clientHeight);

    const byWidth = hostWidth ? hostWidth / width : Infinity;
    const byHeight = hostHeight ? hostHeight / height : Infinity;
    const scale = Math.max(0.1, Math.min(byWidth, byHeight, maxScale));

    // A pixel either way is the browser rounding the same layout, not a real change
    const seen = seenRef.current;
    if (
      Math.abs(seen.scale - scale) < 0.002 &&
      Math.abs(seen.width - width) <= 1 &&
      Math.abs(seen.height - height) <= 1
    ) return;
    seenRef.current = { scale, width, height };

    setBox((prev) => (
      Math.abs(prev.scale - scale) < 0.002 && prev.width === width && prev.height === height
        ? prev
        : { scale, width, height }
    ));
  }, [mode, maxScale]);

  useLayoutEffect(() => {
    measure();
  });

  // What the fitted board really covers on screen, so whatever sits beside it can line its
  // edges up with the board's own
  useEffect(() => {
    if (!onResize || !box.width) return;
    onResize({ width: box.width * box.scale, height: box.height * box.scale });
  }, [box.width, box.height, box.scale, onResize]);

  useEffect(() => {
    const host = hostRef.current;
    const inner = innerRef.current;
    if (!host || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    // The board settles on its own size a beat after the first paint - it measures itself before
    // it knows how wide it is drawn, and showing all ten frames widens it again. Watching the
    // board as well means the scale is worked out against that real size, so the last frame can
    // never end up off the edge of the page.
    if (inner) observer.observe(inner);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div
      ref={hostRef}
      className={`relative flex items-center overflow-hidden ${
        center ? 'justify-center' : 'justify-start'
      } ${className}`}
      style={style}
    >
      <div
        style={{
          width: box.width * box.scale,
          height: box.height * box.scale,
          position: 'relative'
        }}
      >
        <div
          ref={innerRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 'max-content',
            transform: `scale(${box.scale})`,
            transformOrigin: 'top left'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
