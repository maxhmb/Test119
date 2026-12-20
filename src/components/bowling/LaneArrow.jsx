import React, { useMemo } from 'react';

// Every lane arrow rides one shared timeline, so the two columns bounce in step no matter when
// each bowler steps up and their own arrow mounts
const ARROW_CYCLE_MS = 2600;
const ARROW_EPOCH = Date.now();
const arrowPhase = () => -((Date.now() - ARROW_EPOCH) % ARROW_CYCLE_MS) / 1000;

// The arrow that marks the bowler who is up: it points at the lane they start on, bounces that
// way, and flips the starting lane when clicked
export default function LaneArrow({ side, textColor, nameSize, onClick }) {
  // The shared phase is read once, when this arrow mounts. The negative delay drops it onto the
  // one timeline every arrow rides; holding the value still means a re-render never restarts the
  // animation, which is what used to make the arrows jump and re-sync with each other
  const delay = useMemo(() => arrowPhase(), []);

  // It lives in the name column's own left padding, centred between the scoreboard's edge and
  // the first letter, so it costs the row no width and the name never shifts to make room
  const gutter = 12;
  const size = Math.min(5, Math.max(3, Math.round((nameSize || 13) * 0.35)));
  const width = size + 1;
  const travel = Math.max(1, Math.floor((gutter - width) / 2));

  return (
    <span
      role="button"
      title="Click to switch the starting lane"
      onClick={(event) => {
        event.stopPropagation();
        if (onClick) onClick();
      }}
      style={{
        position: 'absolute',
        left: 0,
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${gutter}px`,
        cursor: 'pointer',
        '--arrow-travel': `${travel}px`
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: 0,
          height: 0,
          borderTop: `${size}px solid transparent`,
          borderBottom: `${size}px solid transparent`,
          ...(side === 'left'
            ? { borderRight: `${width}px solid ${textColor}` }
            : { borderLeft: `${width}px solid ${textColor}` }),
          // A slow, even bounce that never stops while this bowler is up. The direction is a
          // variable, so flipping the lane swaps the way it travels without restarting it
          '--arrow-dir': side === 'left' ? -1 : 1,
          animation: `lane-arrow-bounce ${ARROW_CYCLE_MS}ms ease-in-out infinite`,
          animationDelay: `${delay}s`
        }}
      />
    </span>
  );
}
