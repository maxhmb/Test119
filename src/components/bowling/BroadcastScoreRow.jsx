import React from 'react';
import BowlerNameCell from './BowlerNameCell';

// How a freshly filled score lands in its box
const SCORE_ANIMATIONS = {
  fade: 'score-fill-fade',
  pop: 'score-fill-pop',
  fall: 'score-fill-fall'
};

export default function BroadcastScoreRow({ 
  player, 
  settings,
  frameScores,
  visibleFrames,
  nameColumnWidth,
  frameWidth,
  totalColumnWidth = 56,
  showTotal = false,
  totalScore = 0,
  handicap = 0,
  // How many marks are still waiting on their bonus balls - a double puts two pluses up
  pendingMarks = 0,
  showWl = true,
  // A team's total shares one frame-wide box with the "+" that marks a game still open
  teamTotal = false,
  laneSide = null,
  onFlipLaneStart = null,
  fallbackName = null
}) {
  const textAlign = settings.nameAlignment || 'left';
  // A W-L record only rides the row on a head to head sheet - in a team format the record
  // belongs to the team's own bar, so nothing typed in another format is carried across
  const wl = showWl ? player.wl : '';
  const scoreAnimation = SCORE_ANIMATIONS[settings.scoreEntryAnimation];
  // The row is a single line - name, W-L and handicap all share it, so a handicap can
  // never push the scoreboard taller
  const cellHeight = 24;

  // A team's total shares one frame-wide box, so a three figure total carrying the "+" that
  // marks a game still open steps down until it fits inside that single cell. A head to head
  // total keeps the frame size - its own column is wide enough for it
  const totalSize = settings.frameScoreSize || settings.fontSize;
  // One "+" per mark still waiting on its bonus balls - a double reads "30++"
  const markCount = Math.max(0, Number(pendingMarks) || 0);
  const totalText = totalScore == null ? '' : `${totalScore + handicap}${'+'.repeat(Math.min(markCount, 3))}`;
  const fitChars = totalColumnWidth / (totalSize * 0.62);
  const totalFontSize = teamTotal && totalText.length > fitChars
    ? totalSize * (fitChars / totalText.length)
    : totalSize;

  const getPendingDisplay = (frames, frameIndex, scores) => {
    const frame = frames[frameIndex] || [];
    const roll1 = frame[0];
    const roll2 = frame[1];
    const frameScore = scores[frameIndex];

    // The 10th frame stacks its strikes - "XX" reads as a double, "X" as a single
    if (frameIndex === 9 && (frameScore === null || frameScore === undefined)) {
      const strikes = frame.filter((roll) => roll === 'X' || roll === 10 || roll === '10').length;
      if (strikes >= 2) return 'X'.repeat(Math.min(strikes, 3));
    }

    // If we have a calculated score, show it
    if (frameScore !== null && frameScore !== undefined) {
      return frameScore;
    }
    
    // Show X for pending strike
    if ((roll1 === 'X' || roll1 === 10)) {
      return 'X';
    }
    
    // A spare is a slash, or a running count of 10 after the first two balls with no
    // third ball bowled - a filled third box is a three ball frame, never a spare
    const box3Empty = frame[2] === undefined || frame[2] === '';
    const isSpare = frame.some((roll) => roll === '/') ||
      (roll1 !== undefined && roll1 !== '' && roll2 !== undefined && roll2 !== '' && box3Empty &&
       ((parseInt(roll1) || 0) + (parseInt(roll2) || 0) === 10 || parseInt(roll2) === 10));

    if (isSpare) {
      return '/';
    }
    
    return '';
  };

  const getFrameHighlight = (frames, frameIndex, scores) => {
    if (!settings.highlightStrikesSpares) return null;

    const frame = frames[frameIndex] || [];
    const roll1 = frame[0];
    const roll2 = frame[1];

    const isStrike = roll1 === 'X' || roll1 === 10;
    const box3Empty = frame[2] === undefined || frame[2] === '';
    const isSpare = !isStrike && (frame.some((roll) => roll === '/') ||
      (roll1 !== undefined && roll1 !== '' && roll2 !== undefined && roll2 !== '' && box3Empty &&
       ((parseInt(roll1) || 0) + (parseInt(roll2) || 0) === 10 || parseInt(roll2) === 10)));

    if (!isStrike && !isSpare) return null;

    if (!settings.keepHighlightAfterScore) {
      if (scores[frameIndex] !== null && scores[frameIndex] !== undefined) {
        return null;
      }
    }

    return isStrike ? (settings.strikeColor || '#ef4444') : (settings.spareColor || '#3b82f6');
  };

  // Where every frame line falls, measured from the row's own left edge. They are drawn as one
  // layer on top of the whole row rather than inside the boxes, so a filled strike or spare can
  // never paint over a frame line - the lines are simply above the colour
  const frameLines = visibleFrames.map((_, idx) => Math.round(nameColumnWidth - settings.borderWidth + idx * frameWidth));

  return (
    <div 
      className="flex"
      style={{
        position: 'relative',
        backgroundColor: settings.backgroundColor,
        border: `${settings.borderWidth}px solid ${settings.borderColor}`,
        fontFamily: settings.fontFamily,
        color: settings.textColor
      }}
    >
      {/* Name, then the W-L record in brackets - all one line, same size, and the type
          steps down by itself when the two together do not fit the column */}
      <BowlerNameCell
        player={player}
        settings={settings}
        wl={wl}
        handicap={handicap}
        textAlign={textAlign}
        laneSide={laneSide}
        onFlipLaneStart={onFlipLaneStart}
        width={nameColumnWidth}
        cellHeight={cellHeight}
        fallbackName={fallbackName}
      />

      {/* Frame Scores Only */}
      <div className="flex">
        {visibleFrames.map((frameIndex, idx) => {
          const display = getPendingDisplay(player.frames, frameIndex, frameScores);
          const highlight = getFrameHighlight(player.frames, frameIndex, frameScores);
          return (
            <div 
              key={frameIndex}
              className="flex items-center justify-center"
              style={{
                // The colour and the frame line are drawn as layers of their own, so neither
                // can ever paint over the other
                position: 'relative',
                // Pinned rigid, so an even box can never stretch or squeeze
                flex: `0 0 ${frameWidth}px`,
                width: `${frameWidth}px`,
                maxWidth: `${frameWidth}px`,
                // The separator sits inside the cell, so every frame keeps the same width and
                // the TOTAL box lines up with the TOTAL header above it
                boxSizing: 'border-box',
                // The frame line is drawn inside the cell's right edge, so the box a score
                // actually reads in is that much narrower - the score centres in that box, not
                // in the whole cell. The last frame's right edge is the row's own border, which
                // sits outside the cell, so it needs no allowance
                paddingRight: idx === visibleFrames.length - 1 ? 0 : settings.borderWidth,
                overflow: 'hidden',
                minHeight: cellHeight,
                fontSize: `${settings.frameScoreSize || settings.fontSize}px`,
                fontWeight: settings.frameScoreBold ? 'bold' : 'normal',
                color: highlight ? '#ffffff' : settings.textColor
              }}
            >
              {/* The mark's colour fills the whole box on the bottom layer, under the frame
                  lines, so a filled box can never bleed over a border */}
              {highlight && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: highlight,
                    zIndex: 0
                  }}
                />
              )}
              {/* A fresh key per value replays the fill animation whenever the box changes */}
              <span
                key={String(display)}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  display: 'inline-block',
                  animation: scoreAnimation ? `${scoreAnimation} 0.4s ease-out` : undefined
                }}
              >
                {display}
              </span>
            </div>
          );
        })}
      </div>

      {/* Total - running score plus handicap */}
      {showTotal && (
        <div
          className="flex items-center justify-center"
          style={{
            borderLeft: `${settings.borderWidth}px solid ${settings.borderColor}`,
            width: `${totalColumnWidth}px`,
            minWidth: `${totalColumnWidth}px`,
            boxSizing: 'border-box',
            minHeight: cellHeight,
            fontSize: `${totalFontSize}px`,
            fontWeight: (settings.totalBold ?? settings.frameScoreBold) ? 'bold' : 'normal',
            color: settings.textColor
          }}
        >
          {totalText}
        </div>
      )}

      {/* The frame lines, drawn once for the whole row and above everything else in it - the
          colour of a filled box sits underneath them, so a mark can never cover a border */}
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        {frameLines.map((left, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: `-${settings.borderWidth}px`,
              bottom: `-${settings.borderWidth}px`,
              left: `${left}px`,
              // A border, not a filled strip: drawn the same way as the frame's own edges, so a
              // vertical line is exactly as thick as a horizontal one
              width: 0,
              boxSizing: 'content-box',
              borderLeft: `${settings.borderWidth}px solid ${settings.borderColor}`
            }}
          />
        ))}
        {/* The row's own outline, repainted on top so the colour can never bleed into it */}
        <div
          style={{
            position: 'absolute',
            top: `-${settings.borderWidth}px`,
            left: `-${settings.borderWidth}px`,
            right: `-${settings.borderWidth}px`,
            bottom: `-${settings.borderWidth}px`,
            border: `${settings.borderWidth}px solid ${settings.borderColor}`,
            boxSizing: 'border-box'
          }}
        />
      </div>
    </div>
  );
}
