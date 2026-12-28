import React from 'react';

// Team name, W-L and handicap are entered in the score input - this bar shows them beside the
// frame numbers, above the team's TOTAL column, so a team format needs no HDCP / TOTAL bar
export default function TeamNameBar({ 
  teamName,
  teamWl = '',
  handicap = 0,
  showTotal = false,
  settings,
  nameColumnWidth,
  frameWidth,
  totalColumnWidth = null,
  visibleFrames,
  borderWidth
}) {
  // The TOTAL box keeps the width it reads best at, the same box a head to head board draws
  const totalWidth = totalColumnWidth || frameWidth;
  const textAlign = settings.nameAlignment || 'left';
  // Each cell already carries its separator, so the strip is exactly as wide as the frames
  const framesWidth = visibleFrames.length * frameWidth;
  const justify = textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center';

  // The team name reads at the frame number size, and the strip sits one pixel taller than
  // that type - so every team bar is the same height whatever name is typed in
  const nameSize = settings.frameNumberSize || 10;
  // A set bar height applies in team formats too, so every strip on the board matches
  const barHeight = settings.frameNumberBarHeight || nameSize + 1;

  return (
    <div 
      className="flex items-center"
      style={{
        backgroundColor: settings.borderColor,
        borderLeft: `${borderWidth}px solid ${settings.borderColor}`,
        borderRight: `${borderWidth}px solid ${settings.borderColor}`,
        fontFamily: settings.fontFamily,
        color: settings.textColor,
        height: `${barHeight}px`,
        minHeight: `${barHeight}px`
      }}
    >
      {/* Team name, then the W-L record and the handicap in brackets - all one line */}
      <div 
        className="flex items-center px-3 overflow-hidden"
        style={{ 
          width: `${nameColumnWidth}px`,
          minWidth: `${nameColumnWidth}px`,
          justifyContent: justify
        }}
      >
        {/* The name and its bracketed figures read as one piece - "Team #1 (+50)" - so the
            handicap always sits directly to the right of the name. A long name gives way
            first (it shortens with an ellipsis) while the record and handicap stay whole,
            instead of the handicap being pushed off the end of the strip */}
        <div
          className="flex items-baseline min-w-0"
          style={{
            maxWidth: '100%',
            gap: '2px',
            color: settings.frameNumberColor || '#ffffff',
            fontFamily: settings.fontFamily,
            fontSize: `${nameSize}px`
          }}
        >
          <span
            style={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: (settings.teamNameBold ?? settings.frameNumberBold) ? 'bold' : 'normal',
              lineHeight: 1
            }}
          >
            {teamName}
          </span>
          {(teamWl || handicap > 0) && (
            <span
              style={{
                flexShrink: 0,
                whiteSpace: 'nowrap',
                lineHeight: 1,
                fontWeight: settings.playerInfoBold ? 'bold' : 'normal',
                // The bar is a solid block of the border colour, so the record and the
                // handicap read in the bar's own text colour - the bowler info colour is
                // meant for the white rows and would vanish on here
                color: settings.frameNumberColor || '#ffffff'
              }}
            >
              {[handicap > 0 ? `(+${handicap})` : '', teamWl ? `(${teamWl})` : '']
                .filter(Boolean)
                .join(' ')}
            </span>
          )}
        </div>
      </div>

      {/* Frame numbers */}
      <div className="flex" style={{ width: `${framesWidth}px` }}>
        {visibleFrames.map((frameIndex, idx) => (
          <div
            key={frameIndex}
            className="flex items-center justify-center"
            style={{
              // The number centres in the box the frame line leaves it, exactly like the score
              // below it - the line is drawn in the score row, not here
              paddingRight: idx === visibleFrames.length - 1 ? 0 : borderWidth,
              // Pinned rigid like the score rows below, so a squeezed board can never pull the
              // frame numbers out of line with the boxes underneath them
              flex: `0 0 ${frameWidth}px`,
              width: `${frameWidth}px`,
              maxWidth: `${frameWidth}px`,
              // The separator lives inside the cell, so the frame numbers stay on the same
              // grid as the score rows underneath and the TOTAL box starts exactly where they end
              boxSizing: 'border-box',
              fontSize: `${nameSize}px`,
              fontWeight: settings.frameNumberBold ? 'bold' : 'normal',
              color: settings.frameNumberColor || '#ffffff'
            }}
          >
            {frameIndex + 1}
          </div>
        ))}
      </div>

      {/* The TOTAL box carries the column label - the team's total is printed in the bottom
          corner box of this column, below the bar */}
      {showTotal && (
        <div
          className="flex items-center justify-center"
          style={{
            width: `${totalWidth}px`,
            minWidth: `${totalWidth}px`,
            boxSizing: 'border-box',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            letterSpacing: '-0.04em',
            fontSize: `${nameSize}px`,
            fontWeight: settings.frameNumberBold ? 'bold' : 'normal',
            color: settings.frameNumberColor || '#ffffff',
            lineHeight: 1
          }}
        >
          TOT
        </div>
      )}
    </div>
  );
}
