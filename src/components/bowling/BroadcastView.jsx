import React, { useMemo, useState, useEffect } from 'react';
import BroadcastScoreRow from './BroadcastScoreRow';
import FrameNumberBar from './FrameNumberBar';
import TeamNameBar from './TeamNameBar';
import { getHandicap } from './handicap';
import { getPostedTotal, getPendingMarkPins, getPendingMarkCount } from './ScoreCalculator';
import { TEAM_LAYOUTS } from './StatsCalculator';
import { getLaneSides, getLanePairIndex } from './laneSides';
import { fitNameColumnWidth } from './nameColumnFit';

const BASE_FRAME_WIDTH = 56;
const BASE_FRAME_COUNT = 5;
const NAME_COLUMN_WIDTH = 180;
// TOTAL and HDCP keep the width they have with 5 frames visible
const TOTAL_COLUMN_WIDTH = BASE_FRAME_WIDTH;

// Blinking outline on the bowler whose game is up - colour and blink speed are settings
const hexToRgbTriplet = (hex) => {
  const clean = (hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const value = parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(value)) return '250, 204, 21';
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

// One clock for the whole board. Every lit ring reads its fade from the same tick in the
// same render, so when the outline moves to the next bowler it carries on in step with the
// others instead of each row counting from the moment that row happened to appear
const useBlinkPhase = (active, speed) => {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const cycle = Math.max(200, (speed || 1.2) * 1000);
    const startedAt = Date.now();
    const id = setInterval(() => {
      setPhase(((Date.now() - startedAt) % cycle) / cycle);
    }, 60);
    return () => clearInterval(id);
  }, [active, speed]);
  return phase;
};

// The ring itself - only the bowler who is up gets one. It breathes from full to a whisper
// and back on the shared beat, so every lit row fades in step with the others
const getOutlineStyle = (settings, phase) => {
  const color = settings.outlineColor || '#facc15';
  // At least as thick as the border, so the ring sits right on the border instead of inside it
  const width = Math.max(1, settings.outlineWidth || 3, settings.borderWidth || 1);
  const alpha = 1 - 0.85 * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase));
  return {
    outline: `${width}px solid rgba(${hexToRgbTriplet(color)}, ${alpha.toFixed(3)})`,
    // Drawn inside the row so it covers the row's own border and always lines up with it
    outlineOffset: `-${width}px`,
    // Lifted above the rows and games around it, so nothing overlaps and trims its ends
    position: 'relative',
    zIndex: 10
  };
};

// A locked frame box is sized to the row's own height - the row never grows to make the
// box square, so the broadcast keeps its size and the fonts keep their weight
const LOCKED_BOX = 24;

export { BASE_FRAME_WIDTH as FRAME_WIDTH, NAME_COLUMN_WIDTH };

export default function BroadcastView({
  games,
  matchFormat,
  settings,
  visibleFrames,
  eventName,
  teamNames,
  teamWls = [],
  teamHandicaps = [],
  upGameIndexes = [],
  onFlipLaneStart = null,
  // The frame numbers and event name are drawn as the board's top row or its bottom row
  framesTop = false
}) {
  // The one beat every lit ring fades on
  const blinkPhase = useBlinkPhase(settings.highlightActiveGame, settings.outlineSpeed);

  // The lane each bowler is up on - a small arrow ahead of the name says which side
  const laneSides = useMemo(
    () => getLaneSides(matchFormat, games, settings),
    [
      matchFormat, games, settings.showLaneSide, settings.bowlingStyle, settings.laneSideStart,
      settings.simultaneousPlay, settings.pairsInUse, settings.laneSideStarts
    ]
  );

  // Team formats carry their own TOTAL box on the team's name bar, not a per-bowler column
  const isTeamMode = ['2v2', '2v2v2v2', '3v3', '4v4'].includes(matchFormat);
  // The TOTAL box is always drawn once it is switched on, and otherwise appears as soon as
  // a handicap is entered
  const anyHdcp = games.some(game => (game.players || []).some(player => getHandicap(player) > 0));
  const showTotal = !isTeamMode && (Boolean(settings.showTotalColumn) || anyHdcp);

  // A team with no name typed in still reads as a team on the broadcast
  const teamLabel = (index) => String(teamNames?.[index] || '').trim() || `Team #${index + 1}`;

  // Every row on the board shares one name column, so a fitted column is only as wide as the
  // widest line it carries - the longest name with its W-L and handicap, or a team's bar. It
  // never grows past the width the column always had, so switching the fit on only ever takes
  // blank space away from the right of the longest line
  const nameLinesKey = JSON.stringify([
    games.map((game) => (game.players || []).map((player) => [
      player.name || '', player.wl || '', isTeamMode ? 0 : getHandicap(player)
    ])),
    isTeamMode
      ? (TEAM_LAYOUTS[matchFormat] || []).map((indices, teamIndex) => [
          teamLabel(teamIndex), teamWls?.[teamIndex] || '', parseInt(teamHandicaps?.[teamIndex], 10) || 0
        ])
      : []
  ]);

  const nameColumnWidth = useMemo(() => {
    if (!settings.fitNameColumn) return NAME_COLUMN_WIDTH;

    const nameSize = settings.playerNameSize || settings.fontSize || 13;
    const infoWeight = settings.playerInfoBold ? 'bold' : 'normal';
    const lines = [];

    games.forEach((game, gameIndex) => (game.players || []).forEach((player) => {
      const handicap = isTeamMode ? 0 : getHandicap(player);
      lines.push([
        {
          text: player.name || `Bowler #${gameIndex + 1}`,
          size: nameSize,
          weight: settings.playerNameBold ? 'bold' : 'normal'
        },
        {
          text: `${!isTeamMode && player.wl ? ` (${player.wl})` : ''}${handicap > 0 ? ` +${handicap}` : ''}`,
          size: nameSize,
          weight: infoWeight
        }
      ]);
    }));

    // A team bar carries the team's name and its record at the frame number size
    if (isTeamMode) {
      const barSize = settings.frameNumberSize || 10;
      (TEAM_LAYOUTS[matchFormat] || []).forEach((indices, teamIndex) => {
        const handicap = parseInt(teamHandicaps?.[teamIndex], 10) || 0;
        const record = [handicap > 0 ? `(+${handicap})` : '', teamWls?.[teamIndex] || '']
          .filter(Boolean)
          .join(' ');
        lines.push([
          {
            text: teamLabel(teamIndex),
            size: barSize,
            weight: (settings.teamNameBold ?? settings.frameNumberBold) ? 'bold' : 'normal'
          },
          { text: record ? `  ${record}` : '', size: barSize, weight: infoWeight }
        ]);
      });
    }

    return fitNameColumnWidth(lines, {
      family: settings.fontFamily,
      borderWidth: settings.borderWidth,
      max: NAME_COLUMN_WIDTH
    });
  }, [
    nameLinesKey, settings.fitNameColumn, settings.playerNameSize, settings.playerNameBold,
    settings.playerInfoBold, settings.fontFamily, settings.borderWidth, settings.frameNumberSize,
    settings.teamNameBold, settings.frameNumberBold, isTeamMode, matchFormat
  ]);

  // Frames fill the scorebug's width, or lock to an even box that keeps 10 frames on screen
  const lockFrames = settings.lockFrameShape;
  const FRAME_WIDTH = lockFrames
    ? LOCKED_BOX
    : Math.max(28, Math.floor((BASE_FRAME_WIDTH * BASE_FRAME_COUNT) / visibleFrames.length));
  // TOTAL and HDCP keep the width they read best at - a narrow strip borrows the room
  // from the name column instead of squeezing the numbers
  const TOTAL_WIDTH = TOTAL_COLUMN_WIDTH;
  // A team's TOTAL box only has to hold a three figure total with its two plus signs - "300++"
  // - so it takes just that much room and leaves the rest of the board to the frames. The bar
  // above and every row below share the one width, so the column always lines up
  const teamTotalSize = settings.frameScoreSize || settings.fontSize || 14;
  const teamTotalWidth = Math.ceil(teamTotalSize * 0.62 * 5) + 4;

  const renderFrameBar = (withTotal, showEventName) => (
    <FrameNumberBar
      visibleFrames={visibleFrames}
      settings={settings}
      eventName={eventName}
      nameColumnWidth={nameColumnWidth}
      frameWidth={FRAME_WIDTH}
      totalColumnWidth={TOTAL_WIDTH}
      borderWidth={settings.borderWidth}
      showEventName={showEventName}
      showTotal={withTotal}
    />
  );

  // The frame numbers and event name as the board's top row, when that strip has been
  // dragged above the board. The strip carries one extra pixel of its own colour underneath,
  // tucked behind the first row - the board is scaled to fit a broadcast screen, where every
  // edge can land on a fraction of a pixel, and that spare pixel stops a hairline showing
  // through the join
  const topFrameBar = framesTop ? (
    <div
      style={{
        marginBottom: `-${settings.borderWidth + 1}px`,
        paddingBottom: '1px',
        backgroundColor: settings.borderColor
      }}
    >
      {renderFrameBar(showTotal, true)}
    </div>
  ) : null;

  const renderGame = (
    game,
    gameIndex,
    showFrameBar = false,
    showSeparatorBar = false,
    withTotal = false,
    teamTotalCell = null
  ) => (
    <div key={gameIndex}>
      {game.players.map((player, pIdx) => {
        const score = game.scores[pIdx] || {};
        const isActive = settings.highlightActiveGame && upGameIndexes.includes(gameIndex);
        // The team's total sits in the corner box under its column - the team's own bottom row
        const isTeamTotalRow = Boolean(teamTotalCell) && pIdx === game.players.length - 1;
        return (
          <div
            key={pIdx}
            data-blink-outline={isActive ? 'true' : undefined}
            style={{
              marginTop: pIdx === 0 ? 0 : `-${settings.borderWidth}px`,
              ...(isActive ? getOutlineStyle(settings, blinkPhase) : {})
            }}
          >
            <BroadcastScoreRow
              player={player}
              fallbackName={`Bowler #${gameIndex + 1}`}
              settings={settings}
              frameScores={score.frameScores || []}
              visibleFrames={visibleFrames}
              nameColumnWidth={nameColumnWidth}
              frameWidth={FRAME_WIDTH}
              totalColumnWidth={isTeamMode ? teamTotalWidth : TOTAL_WIDTH}
              showTotal={withTotal}
              // A team's TOTAL is read once, in its bottom corner box, with the team handicap
              // already added - every box above it keeps the column but stays blank
              totalScore={
                isTeamMode
                  ? (isTeamTotalRow ? teamTotalCell.value : null)
                  : getPostedTotal(player.frames || []) + getPendingMarkPins(player.frames || [])
              }
              // A handicap typed for a head to head bowler never rides a team row - the team
              // bar carries the handicap for the whole side
              handicap={isTeamMode ? 0 : getHandicap(player)}
              // A head to head W-L stays on that sheet - the team bar carries its own
              showWl={!isTeamMode}
              teamTotal={isTeamMode}
              // A "+" per mark still waiting on its bonus balls - a double puts two up, so a
              // 9 on the first ball reads its plain total and a double reads its total "++"
              pendingMarks={
                isTeamTotalRow
                  ? teamTotalCell.pending
                  : getPendingMarkCount(player.frames || [])
              }
              // The arrow belongs to the bowler on the approach and nobody else
              laneSide={upGameIndexes.includes(gameIndex) ? laneSides[gameIndex]?.[pIdx] : null}
              // The arrow flips the lane of the pair this bowler is on, so the other pair on
              // the floor keeps its own lane
              onFlipLaneStart={
                onFlipLaneStart
                  ? () => onFlipLaneStart(getLanePairIndex(matchFormat, games, settings, gameIndex))
                  : null
              }
            />
          </div>
        );
      })}
      {showFrameBar && !framesTop && (
        <div style={{ marginTop: `-${settings.borderWidth}px` }}>
          {renderFrameBar(withTotal, !showSeparatorBar)}
        </div>
      )}
    </div>
  );

  // A team's handicap, running total and pending mark - the total is printed in the bottom
  // corner box of the team's column, with the handicap already in it
  const getTeamStats = (gameIndices) => {
    const layout = TEAM_LAYOUTS[matchFormat] || [];
    const teamIndex = layout.findIndex(indices =>
      indices.length === gameIndices.length && indices.every((gi, i) => gi === gameIndices[i])
    );
    // Only the team's own HDCP counts - a handicap typed on a bowler in another format is
    // never carried into a team
    const handicap = parseInt(teamHandicaps[teamIndex], 10) || 0;
    let started = false;
    const teamScore = gameIndices.reduce((sum, gi) => {
      const game = games[gi];
      const player = game?.players?.[0];
      const frames = player?.frames || [];
      if (frames.some((frame) => (frame || []).some((roll) => roll !== undefined && roll !== ''))) {
        started = true;
      }
      // The same frame by frame total the bowler's own row reads, so the team box never
      // disagrees with the sheet
      return sum + (player ? getPostedTotal(frames) + getPendingMarkPins(frames) : 0);
    }, 0);
    // A mark still waiting on a bonus ball reads one "+" in the team box, however many of the
    // team's bowlers are waiting on one - two pluses only ever mean a bowler threw a double,
    // so the box reads what the best of them has rather than adding the team up
    const pending = Math.min(2, gameIndices.reduce((most, gi) => {
      const player = games[gi]?.players?.[0];
      return player ? Math.max(most, getPendingMarkCount(player.frames || [])) : most;
    }, 0));
    return { teamIndex, handicap, total: teamScore + handicap, pending, started };
  };

  // The team name, W-L and handicap share one bar with the frame numbers and the team's TOTAL
  // box, so a team format needs no HDCP / TOTAL bar under its scorecard
  const renderTeamNameBar = (gameIndices) => {
    const { teamIndex, handicap } = getTeamStats(gameIndices);
    return (
      <TeamNameBar
        teamName={teamLabel(teamIndex)}
        teamWl={teamWls?.[teamIndex]}
        handicap={handicap}
        showTotal={Boolean(settings.showTotalColumn) || handicap > 0}
        settings={settings}
        nameColumnWidth={nameColumnWidth}
        frameWidth={FRAME_WIDTH}
        totalColumnWidth={teamTotalWidth}
        visibleFrames={visibleFrames}
        borderWidth={settings.borderWidth}
      />
    );
  };

  // Each team's rows carry the same TOTAL column as the bar above them, so the border
  // between the 10th frame box and the TOTAL box runs straight down the team block
  const renderTeamGroup = (gameIndices) => {
    const { total, pending, started, handicap } = getTeamStats(gameIndices);
    const withTotal = Boolean(settings.showTotalColumn) || handicap > 0;
    // Only the team's bottom corner box reads, and it reads the team's total with its
    // handicap already in it - every box above it stays blank. A team that has not bowled
    // yet still shows its handicap, so the column is never empty
    const teamTotalCell = started || handicap > 0 ? { value: total, pending } : null;
    return (
      <div>
        {gameIndices.map((gi, idx) => (
          <div key={gi} style={{ marginTop: idx === 0 ? 0 : `-${settings.borderWidth}px` }}>
            {renderGame(
              games[gi],
              gi,
              false,
              false,
              withTotal,
              idx === gameIndices.length - 1 ? teamTotalCell : null
            )}
          </div>
        ))}
      </div>
    );
  };

  // Layout based on match format
  if (matchFormat === '1v1') {
    return (
      // A block, not an inline-block: an inline-block leaves a few pixels of line space under
      // it, which would hold the band and ticker off the scoreboard's bottom edge
      <div className="w-fit">
        {topFrameBar}
        {games.slice(0, 2).map((game, gi) => (
          <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
            {renderGame(game, gi, !framesTop && gi === 1, false, showTotal)}
          </div>
        ))}
      </div>
    );
  }

  if (matchFormat === '1v1v1v1') {
    return (
      <div className="flex">
        <div className="inline-block">
          {topFrameBar}
          {games.slice(0, 2).map((game, gi) => (
            <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
              {renderGame(game, gi, !framesTop && gi === 1, false, showTotal)}
            </div>
          ))}
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {topFrameBar}
          {games.slice(2, 4).map((game, gi) => (
            <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
              {renderGame(game, gi + 2, !framesTop && gi === 1, false, showTotal)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (matchFormat === '1v1v1v1v1v1v1v1') {
    // Bowlers 1-2, 3-4, 5-6 and 7-8 are separate matches - a bar splits each pair
    return (
      <div className="flex">
        <div className="inline-block">
          {topFrameBar}
          {games.slice(0, 4).map((game, gi) => (
            <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
              {renderGame(game, gi, gi === 1 || (!framesTop && gi === 3), gi === 1, showTotal)}
            </div>
          ))}
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {topFrameBar}
          {games.slice(4, 8).map((game, gi) => (
            <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
              {renderGame(game, gi + 4, gi === 1 || (!framesTop && gi === 3), gi === 1, showTotal)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (matchFormat === '2v2') {
    return (
      <div className="flex">
        <div className="inline-block">
          {renderTeamNameBar([0, 1])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([0, 1])}
          </div>
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {renderTeamNameBar([2, 3])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([2, 3])}
          </div>
        </div>
      </div>
    );
  }

  if (matchFormat === '2v2v2v2') {
    return (
      <div className="flex">
        <div className="inline-block">
          {renderTeamNameBar([0, 1])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([0, 1])}
          </div>
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamNameBar([2, 3])}
          </div>
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([2, 3])}
          </div>
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {renderTeamNameBar([4, 5])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([4, 5])}
          </div>
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamNameBar([6, 7])}
          </div>
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([6, 7])}
          </div>
        </div>
      </div>
    );
  }

  if (matchFormat === '3v3') {
    return (
      <div className="flex">
        <div className="inline-block">
          {renderTeamNameBar([0, 1, 2])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([0, 1, 2])}
          </div>
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {renderTeamNameBar([3, 4, 5])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([3, 4, 5])}
          </div>
        </div>
      </div>
    );
  }

  if (matchFormat === '4v4') {
    return (
      <div className="flex">
        <div className="inline-block">
          {renderTeamNameBar([0, 1, 2, 3])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([0, 1, 2, 3])}
          </div>
        </div>
        <div className="inline-block" style={{ marginLeft: `-${settings.borderWidth}px` }}>
          {renderTeamNameBar([4, 5, 6, 7])}
          <div style={{ marginTop: `-${settings.borderWidth}px` }}>
            {renderTeamGroup([4, 5, 6, 7])}
          </div>
        </div>
      </div>
    );
  }

  // Default fallback
  return (
    <div className="inline-block">
      {topFrameBar}
      {games.map((game, gi) => (
        <div key={gi} style={{ marginTop: gi === 0 ? 0 : `-${settings.borderWidth}px` }}>
          {renderGame(game, gi, !framesTop && gi === games.length - 1, false, showTotal)}
        </div>
      ))}
    </div>
  );
}
