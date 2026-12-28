import React, { useEffect, useRef, useState } from 'react';

// The bars below the board tuck this far up under it, so a seam can never show
const FOOTER_OVERLAP = 1;

// Scales the broadcast (head-to-head games are twice size) and hangs the bars the user has
// dragged above or below it. Everything around the board is measured from the board itself:
// same length, touching edges.
export default function BroadcastStage({
  scale = 1,
  phase = null,
  coverColor = '#e2e8f0',
  header = null,
  footer = null,
  overlay = null,
  children
}) {
  const contentRef = useRef(null);
  const headerRef = useRef(null);
  const footerRef = useRef(null);
  const [box, setBox] = useState({ width: 0, height: 0, headerHeight: 0, footerHeight: 0 });

  const hasHeader = Boolean(header);
  const hasFooter = Boolean(footer);

  useEffect(() => {
    const host = contentRef.current;
    const headerEl = headerRef.current;
    const footerEl = footerRef.current;

    const update = () => {
      const content = host?.firstElementChild;
      if (!content) return;
      // The bars are drawn at the scoreboard's own layout width and put through the very same
      // scale transform, so the two boxes come from one number and can never drift apart -
      // zooming the page out leaves their edges exactly level.
      // Layout sizes only, never the drawn rect: on the live overlay the whole board sits
      // inside a page that is scaled to fit, and a measured rect carries that scale in with it -
      // which made the bars far wider than the board they belong to.
      const width = content.offsetWidth;
      // The board's own height once its scale is on - the bars below it stack from there
      const height = content.offsetHeight * scale;
      const headerHeight = headerEl?.offsetHeight || 0;
      const footerHeight = footerEl?.offsetHeight || 0;
      setBox((prev) => (
        prev.width === width &&
        prev.height === height &&
        prev.headerHeight === headerHeight &&
        prev.footerHeight === footerHeight
          ? prev
          : { width, height, headerHeight, footerHeight }
      ));
    };

    update();
    const observer = new ResizeObserver(update);
    if (host) observer.observe(host);
    if (host?.firstElementChild) observer.observe(host.firstElementChild);
    if (headerEl) observer.observe(headerEl);
    if (footerEl) observer.observe(footerEl);
    return () => observer.disconnect();
  }, [scale, hasHeader, hasFooter]);

  const wiping = phase === 'erase' || phase === 'reveal';
  // A width of nothing is a stage mid measure, not a board one pixel wide - clipping to that
  // would hide the whole broadcast until the next measurement came in
  const measured = box.width > 0 && box.height > 0;
  // The bars are scaled with the broadcast, so the room they take is their own height at
  // that scale
  const headerRoom = hasHeader ? box.headerHeight * scale : 0;
  const stageHeight = headerRoom + box.height + (hasFooter ? Math.max(0, box.footerHeight * scale - FOOTER_OVERLAP) : 0);

  return (
    <div className="relative">
      {/* Rounded up, so a fraction of a pixel can never shave the bottom edge of a bar -
          at the head to head double scale that shave is the bottom of a descender */}
      {/* Rounded up with a pixel to spare, so a fraction of a pixel can never shave the bottom
          edge of the bars below the board - at the head to head double scale that shave is the
          bottom of a descender */}
      {/* The clip box is the size the board is actually drawn at - the board inside it carries
          the scale, so a box sized to the unscaled layout would cut the far frames off the
          moment the page it sits on is narrower than the board */}
      <div
        className="relative overflow-hidden"
        style={{
          width: measured ? Math.ceil(box.width * scale) + 1 : undefined,
          height: measured ? Math.ceil(stageHeight) + 1 : undefined
        }}
      >
        {hasHeader && (
          <div
            ref={headerRef}
            className="absolute left-0 top-0"
            style={{
              width: box.width || undefined,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              visibility: measured ? 'visible' : 'hidden'
            }}
          >
            {header}
          </div>
        )}

        <div
          ref={contentRef}
          className="w-fit"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            // The header is drawn at the broadcast's scale, so the room it takes is its own
            // height times that scale - the board starts exactly under it, never over it
            marginTop: hasHeader ? box.headerHeight * scale : 0
          }}
        >
          <div>{children}</div>
        </div>

        {hasFooter && (
          <div
            ref={footerRef}
            className="absolute left-0"
            style={{
              top: measured ? headerRoom + box.height - FOOTER_OVERLAP : headerRoom,
              width: box.width || undefined,
              // Scaled by the broadcast's own transform rather than sized by hand, so the
              // bars' edges land on exactly the same pixels as the scoreboard's
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              visibility: measured ? 'visible' : 'hidden'
            }}
          >
            {footer}
          </div>
        )}

        {wiping && (
          <div
            className="absolute left-0 right-0 pointer-events-none"
            style={{
              top: '-10%',
              height: '120%',
              backgroundColor: coverColor,
              animation: `${phase === 'erase' ? 'erase-cover' : 'erase-reveal'} 0.6s linear forwards`
            }}
          />
        )}
      </div>

      {/* Sits exactly on the stage's bottom edge - the ticker's bottom when it is locked.
          It takes up its own space, so the page below moves down instead of being covered */}
      {overlay && <div style={{ width: box.width ? box.width * scale : undefined }}>{overlay}</div>}
    </div>
  );
}
