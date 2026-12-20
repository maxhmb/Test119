import React, { useLayoutEffect, useRef, useState } from 'react';

// One match's chance, read across a single bar: the two coloured arms always span the bar's full
// width and meet at the middle block, which slides towards the side that is behind. Solid colours
// only, green screen safe
export default function WinProbability({ probability, settings, color = '#ffffff', notchColor = '#1e293b', forceWhole = false, sizeScale = 1 }) {
  // The stage scales the whole broadcast (head to head it is drawn twice the size), so the bar is
  // drawn at the board's own layout size and grows with it. The scale is only needed to pick the
  // type size - every width below is read in layout pixels, never in drawn ones
  const measureScale = sizeScale > 0 ? sizeScale : 1;
  // The bar and the block are measured - their widths decide where the arms meet and whether a
  // name or a number still fits inside its own arm
  const barRef = useRef(null);
  const blockRef = useRef(null);
  const [barWidth, setBarWidth] = useState(0);
  const [blockWidth, setBlockWidth] = useState(0);

  useLayoutEffect(() => {
    // Layout sizes only, never the drawn rect: the live overlay sits on a page that is scaled to
    // fit the broadcast, and a measured rect carries that scale in with it - which pulled every
    // name and percentage away from the middle of its arm. offsetWidth ignores every transform
    // and is already in the board's own layout pixels, the same ones the bar is laid out in
    const measure = () => {
      if (barRef.current) setBarWidth(barRef.current.offsetWidth);
      if (blockRef.current) setBlockWidth(blockRef.current.offsetWidth);
    };
    // Measured before the first paint, so nothing flashes in and straight back out
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    if (barRef.current) observer.observe(barRef.current);
    if (blockRef.current) observer.observe(blockRef.current);
    return () => observer.disconnect();
  }, [measureScale]);

  const raw = Math.min(1, Math.max(0, probability?.share ?? 0.5));
  // Tenths suit a tight game, whole numbers read calmer - either way the two sides add to 100.
  // A band shared by eight bowlers is too tight for tenths, so it reads in whole numbers
  const decimals = settings.winProbabilityDecimals && !forceWhole ? 1 : 0;
  const step = decimals ? 10 : 1;
  const share = Math.round(raw * 100 * step) / step;
  const other = Math.round((100 - share) * step) / step;
  // Left at Default the band picks its own size: 9px on the two that sit tightest - the head to
  // head sheet drawn twice the size, and the eight bowler strip - and 11px on a wide board
  const autoSize = forceWhole || measureScale < 1 ? 9 : 11;
  const fontSize = Math.max(1, Math.round(settings.winProbabilityFontSize > 0 ? settings.winProbabilityFontSize : autoSize));
  // One switch bolds the whole band - the names, the percentages and the WIN PROB label
  const weight = settings.winProbabilityBold ? 'bold' : 'normal';
  const lineStyle = {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    minWidth: 0,
    lineHeight: 1.1,
    color,
    fontSize: `${fontSize}px`,
  };

  const px = (value) => Math.max(1, Math.round(value));
  const baseHeight = Math.max(4, settings.winProbabilitySquareHeight || 14);
  const height = px(baseHeight);
  // The moving bar can be thinner than the strip - it is then held in the middle of it, so the
  // middle block keeps the full height and the coloured arms read as a slimmer meter
  const requestedThickness = settings.winProbabilityBarThickness || 0;
  const thickness = requestedThickness > 0 && requestedThickness < baseHeight ? px(requestedThickness) : 0;
  // How round the bar's own ends are - one corner setting, from square to a full pill
  const radius = px(settings.winProbabilityRadius ?? 7);
  // The block keeps its own height, so a short bar never shrinks the WIN PROB label
  const requestedBlockHeight = settings.winProbabilityBlockHeight || 0;
  const blockHeight = px(requestedBlockHeight > 0 ? requestedBlockHeight : baseHeight);
  // The block carries the board's border colour, so it reads as part of the scoreboard
  const labelColor = settings.borderColor || notchColor;
  // The one size setting drives the whole bar, the WIN PROB label included
  const labelSize = fontSize;
  const textWidth = (value) => Math.round(String(value ?? '').length * fontSize * 0.58);
  const inset = px(3);
  const gap = px(5);
  // Where each arm's names and percentages sit inside that arm - beside the middle block, as
  // they always have, or pushed to the left, the centre or the right of the arm they belong to
  const textAlign = ['left', 'center', 'right', 'block'].includes(settings.winProbabilityTextAlign)
    ? settings.winProbabilityTextAlign
    : 'center';
  // Each side can carry a colour of its own - the two arms then read as the two teams, with the
  // names and percentages in white on top of them
  const sideColors = settings.winProbabilitySideColors;
  const armColor = (side) => {
    if (!sideColors) return color;
    return side === 'left'
      ? settings.winProbabilityLeftColor || '#3b82f6'
      : settings.winProbabilityRightColor || '#ef4444';
  };
  const armTextColor = sideColors ? '#ffffff' : labelColor;
  // A solid ring around the type, never a soft glow, so the names and percentages stay readable
  // on either side's colour and the band stays green screen safe
  const outlineWidth = settings.winProbabilityOutline
    ? Math.max(0, settings.winProbabilityOutlineWidth ?? 0.7)
    : 0;
  const outlineColor = settings.winProbabilityOutlineColor || '#000000';
  const textOutline = outlineWidth > 0
    ? [-1, 0, 1]
      .flatMap((dx) => [-1, 0, 1]
        .filter((dy) => dx !== 0 || dy !== 0)
        .map((dy) => `${(dx * outlineWidth).toFixed(2)}px ${(dy * outlineWidth).toFixed(2)}px 0 ${outlineColor}`))
      .join(', ')
    : null;

  const halfBlock = blockWidth / 2;
  // Where the two arms meet. Both arms together always fill the bar, so no dark band is ever
  // left showing at either end - at an even game the meeting point sits dead centre
  const boundary = barWidth > 0 ? (barWidth * share) / 100 : 0;
  // Near a whitewash the block would hang off the end, so the meeting point stops where the block
  // still fits whole - the arms stay full width either way
  const meeting = barWidth > 0 && blockWidth > 0
    ? Math.min(Math.max(boundary, halfBlock), barWidth - halfBlock)
    : boundary;
  const meetingPct = barWidth > 0 ? (meeting / barWidth) * 100 : share;

  // The bar can be drawn shorter than the block and the type it carries, so the wrapper makes
  // room for the tallest of the three and the bar stays centred inside it - a short bar never
  // clips or shrinks the WIN PROB label or the names and percentages
  const stackHeight = Math.max(height, blockHeight, Math.ceil(fontSize * 1.35 + outlineWidth * 2));

  // One side's colour and labels take up the same slice of the bar
  const slice = (side) => {
    const width = barWidth > 0 ? (side === 'left' ? meeting : barWidth - meeting) : 0;
    return { width, pct: barWidth > 0 ? (width / barWidth) * 100 : 0 };
  };

  // The coloured arm - drawn inside the rounded, clipped bar, so both ends finish exactly where
  // the bar does
  const armBox = (side, value) => {
    const { pct } = slice(side);
    return (
      <div
        key={`arm-${side}`}
        style={{
          position: 'absolute',
          ...(side === 'left' ? { left: 0 } : { right: 0 }),
          // Full height unless the moving bar has a thickness of its own, in which case it rides
          // the middle of the strip
          ...(thickness
            ? { top: '50%', height: `${thickness}px`, transform: 'translateY(-50%)' }
            : { top: 0, bottom: 0 }),
          width: `${barWidth > 0 ? pct : value}%`,
          backgroundColor: armColor(side),
          transition: 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      />
    );
  };

  // One side's labels: they sit against the block, the number nearest it, and ride above the bar
  // rather than inside it. Whatever the arm cannot hold is dropped from that arm, never pushed
  // out to the bar's ends
  const labelBox = (side, value, name) => {
    const text = `${value.toFixed(decimals)}%`;
    const numberWidth = textWidth(text);
    const nameWidth = name ? textWidth(name) : 0;
    const { width: armWidth, pct } = slice(side);
    // The block straddles the meeting point, so anything pinned to an arm's inner edge has to
    // clear it before it starts
    const clearance = halfBlock + inset;
    const fromLeft = side === 'left' ? inset : clearance;
    const fromRight = side === 'left' ? clearance : inset;
    const pairWidth = numberWidth + (nameWidth > 0 ? gap + nameWidth : 0);
    // What the arm can hold: the block is never part of the arm, so its half is always taken
    // out of the count, whatever the labels are doing
    const room = armWidth - halfBlock - inset * 2;
    // The percentage goes first, so the name is what stays while there is room for one of them;
    // once not even that fits, the name goes too
    const showName = armWidth > 0 && nameWidth > 0 && room >= nameWidth;
    const showNumber = armWidth > 0 && room >= pairWidth;

    const parts = [];
    (side === 'left' ? ['name', 'number'] : ['number', 'name']).forEach((key) => {
      if (key === 'name' && !showName) return;
      if (key === 'number' && !showNumber) return;
      parts.push({
        key,
        text: key === 'name' ? name : text,
        weight
      });
    });

    if (parts.length === 0) return null;

    return (
      <div
        key={`labels-${side}`}
        style={{
          position: 'absolute',
          ...(side === 'left' ? { left: 0 } : { right: 0 }),
          width: `${barWidth > 0 ? pct : value}%`,
          top: '50%',
          // The band's own height, not the bar's - the type is centred in the whole strip so
          // its descenders can never touch the clipped bottom edge
          height: `${stackHeight}px`,
          transform: 'translateY(-50%)',
          transition: 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '50%',
            transform: 'translateY(-50%)',
            ...(textAlign === 'center'
              // Dead centre of the coloured arm itself - measured from the bar's own end, so the
              // half of the block sitting over that arm never pulls the text off centre
              ? {
                ...(side === 'left'
                  ? { left: `${(armWidth - halfBlock) / 2}px` }
                  : { right: `${(armWidth - halfBlock) / 2}px` }),
                transform: side === 'left' ? 'translate(-50%, -50%)' : 'translate(50%, -50%)'
              }
              : textAlign === 'left'
                ? { left: `${fromLeft}px` }
                : textAlign === 'right'
                  ? { right: `${fromRight}px` }
                  : (side === 'left' ? { right: `${clearance}px` } : { left: `${clearance}px` })),
            display: 'flex',
            alignItems: 'center',
            gap: `${gap}px`,
            whiteSpace: 'nowrap',
            lineHeight: 1,
            color: armTextColor,
            transition: 'left 700ms cubic-bezier(0.22, 1, 0.36, 1), right 700ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          {parts.map((part) => (
            <span
              key={part.key}
              style={{
                fontWeight: part.weight,
                ...(textOutline ? { textShadow: textOutline } : {})
              }}
            >
              {part.text}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div style={lineStyle}>
      <div style={{ position: 'relative', flex: '1 1 auto', minWidth: 0, height: `${stackHeight}px` }}>
        {/* The bar itself is clipped, so its rounded ends stay clean however short it is drawn */}
        <div
          ref={barRef}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            height: `${height}px`,
            transform: 'translateY(-50%)',
            boxSizing: 'border-box',
            borderRadius: `${radius}px`,
            overflow: 'hidden'
          }}
        >
          {armBox('left', share)}
          {armBox('right', other)}
        </div>
        {labelBox('left', share, probability?.mine)}
        {labelBox('right', other, probability?.theirs)}
        {/* The pivot the two arms meet at - a solid block, never transparent, sliding towards the
            side that is behind */}
        <div
          ref={blockRef}
          style={{
            position: 'absolute',
            left: `${meetingPct}%`,
            top: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            // The pivot keeps its own height, so a shorter bar leaves it standing proud of the
            // meter rather than shrinking it
            height: `${blockHeight}px`,
            padding: '0 4px',
            boxSizing: 'border-box',
            backgroundColor: labelColor,
            color: '#ffffff',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            lineHeight: 1,
            fontSize: `${labelSize}px`,
            transition: 'left 700ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          WIN PROB
        </div>
      </div>
    </div>
  );
}
