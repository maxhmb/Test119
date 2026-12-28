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

    // A box that measures nothing is a page mid resize, not a box the board has to fill - keeping
    // the fit it already had stops a moment of no width from throwing the board to the max scale
    // and leaving it there once the page is back
    if (!hostWidth || (mode !== 'width' && !hostHeight)) return;

    const byWidth = hostWidth ? hostWidth / width : Infinity;
    const byHeight = hostHeight ? hostHeight / height : Infinity;
    const scale = Math.max(0.1, Math.min(byWidth, byHeight, maxScale));

    // A fit within a percent of the one already on screen is the browser rounding the same
    // layout, not a real change. Taking it would ask for a render that lays the page out again
    // and works almost the same number back, over and over - the endless loop React stops at
    // "maximum update depth"
    const seen = seenRef.current;
    if (
      seen.scale > 0 &&
      Math.abs(seen.scale - scale) / seen.scale < 0.01 &&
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

  // Measured on the way in, and again whenever the way it fits changes - never on every render,
  // because a render caused by a measurement would only measure again and ask for another one
  useLayoutEffect(() => {
    measure();
  }, [measure]);

  // What the fitted board really covers on screen, so whatever sits beside it can line its
  // edges up with the board's own
  useEffect(() => {
    if (!onResize || !box.width) return;
    onResize({ width: box.width * box.scale, height: box.height * box.scale });
  }, [box.width, box.height, box.scale, onResize]);

  // A window resize is measured again on its own, so the very last size the page settles on is
  // always the one the board is fitted to - a resize that slips past the observer can never
  // leave the board drawn for a size the page no longer has
  useEffect(() => {
    const onWindowResize = () => measure();
    window.addEventListener('resize', onWindowResize);
    return () => window.removeEventListener('resize', onWindowResize);
  }, [measure]);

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

  // Until a size has really been worked out there is nothing to fit to - the content is drawn
  // in the flow at its own size rather than inside a box of no width, so a measurement that has
  // not landed yet can never leave the board clipped away to nothing
  const measured = box.width > 0 && box.height > 0;

  return (
    <div
      ref={hostRef}
      className={`relative flex items-center ${measured ? 'overflow-hidden' : ''} ${
        center ? 'justify-center' : 'justify-start'
      } ${className}`}
      style={style}
    >
      <div
        style={measured ? {
          width: box.width * box.scale,
          height: box.height * box.scale,
          position: 'relative'
        } : undefined}
      >
        <div
          ref={innerRef}
          style={measured ? {
            position: 'absolute',
            top: 0,
            left: 0,
            width: 'max-content',
            transform: `scale(${box.scale})`,
            transformOrigin: 'top left'
          } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
