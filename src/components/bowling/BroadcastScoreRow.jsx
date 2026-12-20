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
  pendingMark = false,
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
  const totalText = totalScore == null ? '' : `${totalScore + handicap}${pendingMark ? '+' : ''}`;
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

  return (
    <div 
      className="flex"
      style={{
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
                borderLeft: idx > 0 ? `${settings.borderWidth}px solid ${settings.borderColor}` : 'none',
                // Pinned rigid, so an even box can never stretch or squeeze
                flex: `0 0 ${frameWidth}px`,
                width: `${frameWidth}px`,
                maxWidth: `${frameWidth}px`,
                // The separator is part of the cell, so every frame keeps the same width and
                // the TOTAL box lines up with the TOTAL header above it
                boxSizing: 'border-box',
                overflow: 'hidden',
                minHeight: cellHeight,
                fontSize: `${settings.frameScoreSize || settings.fontSize}px`,
                fontWeight: settings.frameScoreBold ? 'bold' : 'normal',
                backgroundColor: highlight || undefined,
                color: highlight ? '#ffffff' : settings.textColor
              }}
            >
              {/* A fresh key per value replays the fill animation whenever the box changes */}
              <span
                key={String(display)}
                style={{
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
    </div>
  );
}
