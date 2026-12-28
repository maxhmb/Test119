import React from 'react';

export default function FrameNumberBar({ 
  visibleFrames, 
  settings,
  eventName,
  nameColumnWidth,
  frameWidth,
  borderWidth,
  totalColumnWidth = 56,
  showEventName = true,
  showTotal = false
}) {
  const textAlign = settings.nameAlignment || 'left';
  // Each cell already carries its separator, so the strip is exactly as wide as the frames
  const framesWidth = visibleFrames.length * frameWidth;
  const justify = textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center';
  // TOTAL reads at exactly the frame number size, so the whole strip is one face
  const frameNumberSize = settings.frameNumberSize || 10;
  const totalLabelSize = frameNumberSize;
  // The event name reads at the frame number size, so the whole strip shares one size
  const nameSize = frameNumberSize;
  // The strip sits exactly one pixel taller than the type on it, so it packs tight
  // against the board without clipping - a set height overrides that
  const barHeight = settings.frameNumberBarHeight || frameNumberSize + 1;

  return (
    <div 
      className="flex"
      style={{
        backgroundColor: settings.borderColor,
        borderLeft: `${borderWidth}px solid ${settings.borderColor}`,
        borderRight: `${borderWidth}px solid ${settings.borderColor}`,
        fontFamily: settings.fontFamily,
        color: settings.textColor,
        height: `${barHeight}px`,
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}
    >
      {/* Event Name - entered in the score input below */}
      {showEventName ? (
        <div 
          className="flex items-center px-3 overflow-hidden"
          style={{ 
            width: `${nameColumnWidth}px`,
            minWidth: `${nameColumnWidth}px`,
            justifyContent: justify
          }}
        >
          <span
            style={{
              color: settings.frameNumberColor || '#ffffff',
              fontSize: `${nameSize}px`,
              fontWeight: settings.frameNumberBold ? 'bold' : 'normal',
              textAlign: textAlign,
              lineHeight: 1,
              width: '100%',
              // A name column fitted to the bowlers can be narrower than a long event name,
              // so it trails off with an ellipsis instead of being cut mid-letter
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {/* Nothing typed yet still reads as the event's slot on the broadcast */}
            {eventName || 'Event Name'}
          </span>
        </div>
      ) : (
        <div style={{ width: `${nameColumnWidth}px`, minWidth: `${nameColumnWidth}px` }} />
      )}

      {/* Frame Numbers */}
      <div className="flex" style={{ width: `${framesWidth}px` }}>
        {visibleFrames.map((frameIndex, idx) => (
          <div 
            key={frameIndex}
            className="flex items-center justify-center"
            style={{ 
              // The number centres in the box the frame line leaves it, exactly like the score
              // below it - the line is drawn in the score row, not here
              paddingRight: idx === visibleFrames.length - 1 ? 0 : borderWidth,
              width: `${frameWidth}px`,
              boxSizing: 'border-box',
              fontSize: `${frameNumberSize}px`,
              fontWeight: settings.frameNumberBold ? 'bold' : 'normal',
              color: settings.frameNumberColor || '#ffffff'
            }}
          >
            {frameIndex + 1}
          </div>
        ))}
      </div>

      {/* Total column */}
      {showTotal && (
        <div
          className="flex items-center justify-center"
          style={{
            // The separator is the board's own border, never a lighter strip, so the last
            // frame and the TOTAL box read as one strip
            borderLeft: `${borderWidth}px solid ${settings.borderColor}`,
            width: `${totalColumnWidth}px`,
            minWidth: `${totalColumnWidth}px`,
            boxSizing: 'border-box',
            overflow: 'hidden',
            padding: 0,
            fontSize: `${totalLabelSize}px`,
            fontWeight: (settings.totalBold ?? settings.frameNumberBold) ? 'bold' : 'normal',
            color: settings.frameNumberColor || '#ffffff'
          }}
        >
          TOTAL
        </div>
      )}
    </div>
  );
}
