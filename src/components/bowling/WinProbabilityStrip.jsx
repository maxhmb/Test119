import React from 'react';
import WinProbability from './WinProbability';

// The win probability in a band of its own, running the scoreboard's full width just above
// the ticker. One match reads across the whole band; when a format has more than one match on
// the sheet they share it evenly, each with its own air around it
export default function WinProbabilityStrip({ matches, settings, position = 'below', sizeScale = 1, forceWhole = false }) {
  if (!matches || !matches.length) return null;
  // The band rides the ticker, so it takes the ticker's own colours and always reads
  const color = settings.tickerTextColor || '#ffffff';
  const notchColor = settings.tickerBackgroundColor || '#1e293b';
  // The board's own border carries on around the bar, so the coloured arms stop just inside the
  // scoreboard's frame instead of running out over its very edge
  const edge = settings.borderWidth || 0;
  const frame = edge > 0 ? `${edge}px solid ${settings.borderColor || '#000000'}` : undefined;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        // Just a hair between neighbouring matches, so a shared band still reads as one strip
        gap: '2px',
        // The band runs the full width it is given - the read reaches right out to both ends,
        // past the name column above it
        width: '100%',
        boxSizing: 'border-box',
        borderLeft: frame,
        borderRight: frame,
        ...(position === 'above' ? { borderTop: frame } : { borderBottom: frame }),
        overflow: 'hidden',
        backgroundColor: settings.tickerBackgroundColor || '#1e293b',
        fontFamily: settings.fontFamily,
        color
      }}
    >
      {matches.map((match) => (
        <div key={match.key} style={{ flex: '1 1 0', minWidth: 0, overflow: 'hidden' }}>
          <WinProbability
            probability={match}
            settings={settings}
            color={color}
            notchColor={notchColor}
            forceWhole={forceWhole}
            sizeScale={sizeScale}
          />
        </div>
      ))}
    </div>
  );
}
