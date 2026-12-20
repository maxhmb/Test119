import React, { useLayoutEffect, useRef, useState } from 'react';
import LaneArrow from './LaneArrow';

// The name column's own padding, each side - the room a name has to fit inside
const PADDING = 12;
// A name never shrinks past this, so even a very long one still reads on the board
const MIN_SIZE = 7;
const STEP = 0.5;

// A bowler's name with the W-L record and handicap that ride it. A line too long for the
// column steps its own type down until it fits - the record and handicap are what usually
// push a name over the edge
export default function BowlerNameCell({
  player,
  settings,
  wl = '',
  handicap = 0,
  textAlign = 'left',
  laneSide = null,
  onFlipLaneStart = null,
  width,
  cellHeight = 24,
  // What the row reads as while the name box is still empty
  fallbackName = null
}) {
  const baseSize = settings.playerNameSize || settings.fontSize || 13;
  // The name is bold only when the setting asks for it - a W-L record never bolds it
  const bold = Boolean(settings.playerNameBold);
  const name = player.name || fallbackName || 'Bowler';
  const record = `${wl ? ` (${wl})` : ''}${handicap > 0 ? ` +${handicap}` : ''}`;

  // Everything the line's width depends on - when one of them changes the fit starts over
  const fitKey = [name, record, baseSize, bold, settings.fontFamily, width].join('|');
  const [fit, setFit] = useState({ key: fitKey, size: baseSize });
  const size = fit.key === fitKey ? fit.size : baseSize;

  const boxRef = useRef(null);
  const measureRef = useRef(null);

  // Measure the line at the size it is drawn at and step down until it sits inside the
  // column. Runs after every render, so a name that now fits grows back on its own
  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;
    const room = box.clientWidth - PADDING * 2;
    if (measure.offsetWidth > room && size > MIN_SIZE) {
      setFit({ key: fitKey, size: Math.max(MIN_SIZE, Number((size - STEP).toFixed(2))) });
    }
  });

  return (
    <div
      ref={boxRef}
      className="flex flex-col justify-center px-3"
      style={{
        position: 'relative',
        borderRight: `${settings.borderWidth}px solid ${settings.borderColor}`,
        width: `${width}px`,
        minWidth: `${width}px`,
        minHeight: `${cellHeight}px`,
        overflow: 'hidden',
        alignItems: textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center'
      }}
    >
      {/* The same line measured off screen - it decides whether the name has to shrink */}
      <span
        ref={measureRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 'max-content',
          visibility: 'hidden',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          fontSize: `${size}px`,
          fontWeight: bold ? 'bold' : 'normal'
        }}
      >
        {name}
        {record}
      </span>

      <span
        style={{
          fontSize: `${size}px`,
          fontWeight: bold ? 'bold' : 'normal',
          textAlign,
          whiteSpace: 'nowrap'
        }}
      >
        {/* Only the bowler who is up carries the arrow - it points at the lane they are on and
            bounces that way as they step on. Clicking it flips the starting lane */}
        {laneSide && (
          <LaneArrow
            side={laneSide}
            textColor={settings.textColor}
            nameSize={baseSize}
            onClick={onFlipLaneStart}
          />
        )}
        {name}
        {/* The record sits in the brackets, the handicap follows it outside them */}
        {record && (
          <span
            style={{
              fontWeight: settings.playerInfoBold ? 'bold' : 'normal',
              color: settings.playerInfoColor || settings.textColor
            }}
          >
            {record}
          </span>
        )}
      </span>
    </div>
  );
}
