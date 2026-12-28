import React from 'react';
import { Input } from "@/components/ui/input";
import { DragDropContext } from '@hello-pangea/dnd';
import { GripVertical } from 'lucide-react';
import TeamHandicapBar from './TeamHandicapBar';
import TeamBlockDrag from './TeamBlockDrag';
import SwapRow from './SwapRow';
import { TEAM_LAYOUTS } from './StatsCalculator';
import { frameBoxCount } from './gameRules';

const FRAME_WIDTH = 76;
// The narrowest the name column is ever allowed to get - it normally takes whatever room the
// frames leave over, so the name box is as long as the sheet allows
const NAME_COLUMN_WIDTH = 170;

// The sheet's own width: the name column at its narrowest plus all ten frames. Whatever draws
// the sheet scales this whole width to the room it has, so all ten frames always show at once
export const INPUT_SHEET_WIDTH = NAME_COLUMN_WIDTH + FRAME_WIDTH * 10;

const COLUMN_LAYOUTS = {
  '1v1v1v1': { left: [0, 1], right: [2, 3] },
  '1v1v1v1v1v1': { left: [0, 1, 2], right: [3, 4, 5] },
  '1v1v1v1v1v1v1v1v1': { left: [0, 1, 2, 3], right: [4, 5, 6, 7] },
  '2v2': { left: [0, 1], right: [2, 3] },
  '2v2v2v2': { left: [0, 1, 2, 3], right: [4, 5, 6, 7] },
  '3v3': { left: [0, 1, 2], right: [3, 4, 5] },
  '4v4': { left: [0, 1, 2, 3], right: [4, 5, 6, 7] },
};

function getAcrossGame(gameIndex, matchFormat) {
  const layout = COLUMN_LAYOUTS[matchFormat];
  if (!layout) return null;
  const leftIdx = layout.left.indexOf(gameIndex);
  if (leftIdx !== -1) return layout.right[leftIdx] ?? null;
  const rightIdx = layout.right.indexOf(gameIndex);
  if (rightIdx !== -1) return layout.left[rightIdx] ?? null;
  return null;
}

function FrameInputCell({ frameIndex, gameIndex, playerIndex, rolls, onRollChange, isTenthFrame, onNavigate }) {
  // A ball typed in stays in its own box - the cursor only ever moves where the operator sends it
  const handleRollInput = (rollIndex, value) => {
    const upperValue = value.toUpperCase();

    if (upperValue === '') {
      onRollChange(frameIndex, rollIndex, '');
      return;
    }
    if (upperValue === 'X' || upperValue === '/') {
      onRollChange(frameIndex, rollIndex, upperValue);
      return;
    }
    if (upperValue === '-') {
      onRollChange(frameIndex, rollIndex, 0);
      return;
    }
    const num = parseInt(value, 10);
    if (Number.isNaN(num) || num < 0 || num > 10) return;
    onRollChange(frameIndex, rollIndex, num);
  };

  const getRollDisplay = (rollIndex) => {
    const roll = rolls[rollIndex];
    if (roll === undefined || roll === '') return '';
    if (roll === 0) return '-';
    if (roll === 'X' || roll === '/') return roll;
    return roll.toString();
  };

  const handleKeyDown = (e, rollIndex) => {
    onNavigate(e, { gameIndex, playerIndex, field: 'frame', frameIndex, rollIndex });
  };

  return (
    <div className="flex h-full">
      {/* Ten-pin draws two boxes a frame, duckpin three - the tenth keeps its three either way */}
      {Array.from({ length: frameBoxCount(frameIndex) }, (_, rollIndex) => (
        <div key={rollIndex} data-cell-id={`${gameIndex}-${playerIndex}-${frameIndex}-${rollIndex}`} className="flex-1 h-full">
          <Input
            value={getRollDisplay(rollIndex)}
            onChange={(e) => handleRollInput(rollIndex, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, rollIndex)}
            className="w-full text-center p-0 font-bold rounded-none border-0 border-r last:border-r-0"
            style={{
              backgroundColor: 'white',
              fontSize: '14px',
              borderColor: '#ccc',
              minWidth: 0,
              height: '100%',
              color: '#1e293b'
            }}
            maxLength={2}
          />
        </div>
      ))}
    </div>
  );
}

function InputScoreRow({ 
  player, 
  gameIndex,
  playerIndex,
  onNameChange,
  onInfoChange,
  onWlChange,
  onRollChange,
  onNavigate,
  visibleFrames,
  settings,
  nameColumnWidth,
  frameWidth,
  isTeamMode,
  rowRef,
  dragProps,
  dragHandleProps
}) {
  const textAlign = settings.nameAlignment || 'left';
  
  return (
    <div 
      ref={rowRef}
      {...dragProps}
      className="flex w-full"
      style={{
        ...(dragProps?.style || {}),
        backgroundColor: '#f8fafc',
        border: `${settings.borderWidth}px solid #94a3b8`,
        fontFamily: settings.fontFamily
      }}
    >
      {/* Player Name and Info - the grip at its left picks the row up */}
      <div 
        className="flex items-center border-r overflow-hidden"
        style={{ 
          borderColor: '#94a3b8',
          // The name column takes every pixel the frames don't need, so the sheet ends exactly
          // where the broadcast board ends instead of stopping short of it
          flex: 1,
          minWidth: `${nameColumnWidth}px`,
          height: isTeamMode ? '26px' : '30px'
        }}
      >
        {dragHandleProps && (
          <div
            {...dragHandleProps}
            title="Drag to move this bowler"
            className="flex items-center justify-center self-stretch pl-1 pr-0.5 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-3 h-3" />
          </div>
        )}
        {/* Name, W-L and HDCP read across one line, the way the board above reads them */}
        <div className="flex items-center gap-1 px-1 overflow-hidden" style={{ flex: 1, minWidth: 0 }}>
        <div data-cell-id={`${gameIndex}-${playerIndex}-name`} style={{ flex: 1, minWidth: 0 }}>
          <Input
            value={player.name}
            onChange={(e) => onNameChange(gameIndex, playerIndex, e.target.value)}
            onKeyDown={(e) => onNavigate(e, { gameIndex, playerIndex, field: 'name' })}
            placeholder={`Bowler #${gameIndex + 1}`}
            className="border-none shadow-none focus-visible:ring-0 p-0 h-auto bg-transparent w-full min-w-0"
            style={{
              fontSize: `${settings.playerNameSize || 10}px`,
              fontWeight: settings.playerNameBold ? 'bold' : 'normal',
              textAlign: textAlign,
              color: '#1e293b',
              lineHeight: 1.2,
              // The field's own padding is what crowded the line in a split screen - the box
              // itself is narrow enough there, so every pixel of it is given to the text
              paddingLeft: 0,
              paddingRight: 0
            }}
          />
        </div>
        {/* The record and the handicap ride together at the far end of the column. A narrow
            sheet then pulls the record towards the handicap rather than onto the name, which
            is what it used to crowd as the page was resized */}
        {!isTeamMode && (
        <div className="flex items-center gap-1 shrink-0">
          <div data-cell-id={`${gameIndex}-${playerIndex}-wl`} style={{ width: 40, flexShrink: 0 }}>
            <Input
              value={player.wl || ''}
              onChange={(e) => onWlChange(gameIndex, playerIndex, e.target.value)}
              onKeyDown={(e) => onNavigate(e, { gameIndex, playerIndex, field: 'wl' })}
              placeholder="W-L"
              className="border-none shadow-none focus-visible:ring-0 p-0 h-auto bg-transparent w-full min-w-0"
              style={{
                fontSize: `${settings.playerInfoSize || 12}px`,
                // Read against the handicap it belongs with, never against the name
                textAlign: 'right',
                color: settings.playerInfoColor || '#000000',
                fontWeight: settings.playerInfoBold ? 'bold' : 'normal',
                lineHeight: 1.1,
                paddingLeft: 0,
                paddingRight: 0
              }}
            />
          </div>
          <div data-cell-id={`${gameIndex}-${playerIndex}-info`} style={{ width: 46, flexShrink: 0 }}>
            <Input
              value={player.info || ''}
              onChange={(e) => onInfoChange(gameIndex, playerIndex, e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => onNavigate(e, { gameIndex, playerIndex, field: 'info' })}
              placeholder="HDCP"
              inputMode="numeric"
              className="border-none shadow-none focus-visible:ring-0 p-0 h-auto bg-transparent w-full min-w-0"
              style={{
                fontSize: `${settings.playerInfoSize || 12}px`,
                textAlign: 'right',
                color: settings.playerInfoColor || '#000000',
                fontWeight: settings.playerInfoBold ? 'bold' : 'normal',
                lineHeight: 1.1,
                paddingLeft: 0,
                paddingRight: 0
              }}
            />
          </div>
        </div>
        )}
        </div>
      </div>

      {/* Frame Inputs */}
      <div className="flex shrink-0">
        {visibleFrames.map((frameIndex, idx) => (
          <div 
            key={frameIndex}
            className="flex items-center justify-center"
            style={{ 
              borderLeft: idx > 0 ? `${settings.borderWidth}px solid #94a3b8` : 'none',
              width: `${frameWidth}px`,
              flexShrink: 0,
              height: isTeamMode ? '26px' : '30px'
            }}
          >
            <FrameInputCell
              frameIndex={frameIndex}
              gameIndex={gameIndex}
              playerIndex={playerIndex}
              rolls={player.frames?.[frameIndex] || []}
              onRollChange={(fi, ri, val) => onRollChange(gameIndex, playerIndex, fi, ri, val)}
              isTenthFrame={frameIndex === 9}
              onNavigate={onNavigate}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function FrameNumberHeader({ visibleFrames, settings, nameColumnWidth, frameWidth, eventName, onEventNameChange }) {
  return (
    <div 
      className="flex w-full"
      style={{
        backgroundColor: '#475569',
        color: '#ffffff',
        borderLeft: `${settings.borderWidth}px solid #475569`,
        borderRight: `${settings.borderWidth}px solid #475569`,
        fontFamily: settings.fontFamily
      }}
    >
      <div 
        className="flex items-center px-2 py-0.5"
        style={{ 
          flex: 1,
          minWidth: `${nameColumnWidth}px`
        }}
      >
        <Input
          value={eventName || ''}
          onChange={(e) => onEventNameChange?.(e.target.value)}
          placeholder="Event Name"
          className="border-none shadow-none focus-visible:ring-0 p-0 h-auto bg-transparent w-full placeholder:text-slate-300"
          style={{
            fontSize: '10px',
            fontWeight: 'bold',
            color: '#ffffff',
            minWidth: 0
          }}
        />
      </div>
      <div className="flex shrink-0">
        {visibleFrames.map((frameIndex, idx) => (
          <div 
            key={frameIndex}
            className="flex items-center justify-center"
            style={{ 
              borderLeft: idx > 0 ? '1px solid #64748b' : 'none',
              width: `${frameWidth}px`,
              flexShrink: 0,
              fontSize: '10px',
              fontWeight: 'bold',
              padding: '2px 0'
            }}
          >
            {frameIndex + 1}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function InputPanel({ 
  games,
  matchFormat,
  onNameChange,
  onInfoChange,
  onWlChange,
  onRollChange, 
  visibleFrames,
  settings,
  teamNames = [],
  teamWls = [],
  teamHandicaps = [],
  eventName = '',
  onEventNameChange,
  onTeamNameChange,
  onTeamWlChange,
  onTeamHandicapChange,
  onSwapGames,
  onSwapTeams
}) {
  // Dropping a bowler row on another row swaps the two over. Team strips lift their whole block
  // with a plain pointer drag (see TeamBlockDrag) and call onSwapTeams themselves
  const handleDragEnd = ({ source, destination }) => {
    if (!destination || destination.droppableId === source.droppableId) return;
    const from = Number(source.droppableId.split('-')[1]);
    const to = Number(destination.droppableId.split('-')[1]);
    if (Number.isNaN(from) || Number.isNaN(to) || from === to) return;
    onSwapGames?.(from, to);
  };

  const firstVisibleFrame = visibleFrames[0];
  const lastVisibleFrame = visibleFrames[visibleFrames.length - 1];
  const teamLayout = TEAM_LAYOUTS[matchFormat];
  const isTeamMode = !!teamLayout;

  const handleNavigate = (e, { gameIndex, playerIndex, field, frameIndex, rollIndex, teamIndex: teamFromBar }) => {
    let direction = null;

    if (e.key === 'ArrowUp') direction = 'up';
    else if (e.key === 'ArrowDown') direction = 'down';
    else if (e.key === 'ArrowLeft') direction = 'left';
    else if (e.key === 'ArrowRight') direction = 'right';
    else if (field === 'frame') {
      // WASD only walks the score boxes - never while typing a bowler name
      const key = e.key.toLowerCase();
      // The space bar steps to the next box, exactly as the right arrow does
      if (e.key === ' ') direction = 'right';
      else if (key === 'w') direction = 'up';
      else if (key === 's') direction = 'down';
      else if (key === 'a') direction = 'left';
      else if (key === 'd') direction = 'right';
      else if (e.key === 'Backspace') {
        const roll = games[gameIndex]?.players?.[playerIndex]?.frames?.[frameIndex]?.[rollIndex];
        if (roll === undefined || roll === '') direction = 'left';
      }
    }

    if (!direction) return;
    e.preventDefault();

    // Where this bowler sits in their team, so the team strip can be walked into
    const teamIndex = teamFromBar !== undefined
      ? teamFromBar
      : (teamLayout ? teamLayout.findIndex((list) => list.includes(gameIndex)) : -1);
    const teamGames = teamIndex >= 0 ? teamLayout[teamIndex] : [];
    const firstTeamGame = teamGames[0];
    const lastTeamGame = teamGames[teamGames.length - 1];

    let targetId = null;

    if (field.startsWith('team')) {
      // The team name, W-L and handicap strip that opens each team block
      if (direction === 'right') {
        if (field === 'teamName') targetId = `t-${teamIndex}-wl`;
        else if (field === 'teamWl') targetId = `t-${teamIndex}-hdcp`;
      } else if (direction === 'left') {
        if (field === 'teamHdcp') targetId = `t-${teamIndex}-wl`;
        else if (field === 'teamWl') targetId = `t-${teamIndex}-name`;
      } else if (direction === 'down') {
        if (firstTeamGame !== undefined) targetId = `${firstTeamGame}-0-name`;
      } else if (teamIndex > 0) {
        // Up steps back out to the strip that closes the team above
        targetId = `t-${teamIndex - 1}-hdcp`;
      }
    } else if (direction === 'right') {
      if (field === 'name') {
        targetId = `${gameIndex}-${playerIndex}-${firstVisibleFrame}-0`;
      } else if (field === 'wl') {
        // W-L, then the handicap, then the scores
        targetId = `${gameIndex}-${playerIndex}-info`;
      } else if (field === 'info') {
        targetId = `${gameIndex}-${playerIndex}-${firstVisibleFrame}-0`;
      } else if (rollIndex < frameBoxCount(frameIndex) - 1) {
        targetId = `${gameIndex}-${playerIndex}-${frameIndex}-${rollIndex + 1}`;
      } else if (frameIndex !== lastVisibleFrame) {
        targetId = `${gameIndex}-${playerIndex}-${frameIndex + 1}-0`;
      } else {
        const across = getAcrossGame(gameIndex, matchFormat);
        if (across !== null) targetId = `${across}-${playerIndex}-name`;
      }
    } else if (direction === 'left') {
      if (field === 'info') {
        targetId = `${gameIndex}-${playerIndex}-wl`;
      } else if (field === 'wl') {
        targetId = `${gameIndex}-${playerIndex}-name`;
      } else if (field === 'name') {
        const across = getAcrossGame(gameIndex, matchFormat);
        if (across !== null) targetId = `${across}-${playerIndex}-${lastVisibleFrame}-2`;
      } else if (rollIndex > 0) {
        targetId = `${gameIndex}-${playerIndex}-${frameIndex}-${rollIndex - 1}`;
      } else if (frameIndex !== firstVisibleFrame) {
        targetId = `${gameIndex}-${playerIndex}-${frameIndex - 1}-${frameBoxCount(frameIndex - 1) - 1}`;
      } else {
        targetId = `${gameIndex}-${playerIndex}-name`;
      }
    } else if (direction === 'down') {
      if (field === 'name') {
        if (!isTeamMode) targetId = `${gameIndex}-${playerIndex}-wl`;
        // Past the team's last bowler the next strip down opens the next team
        else if (gameIndex === lastTeamGame) targetId = `t-${teamIndex + 1}-name`;
        else targetId = `${gameIndex + 1}-${playerIndex}-name`;
      } else if (field === 'info' || field === 'wl') {
        targetId = `${gameIndex + 1}-${playerIndex}-name`;
      } else {
        targetId = `${gameIndex + 1}-${playerIndex}-${frameIndex}-${rollIndex}`;
      }
    } else if (direction === 'up') {
      if (field === 'name') {
        if (!isTeamMode) targetId = `${gameIndex - 1}-${playerIndex}-wl`;
        else if (gameIndex === firstTeamGame) targetId = `t-${teamIndex}-hdcp`;
        else targetId = `${gameIndex - 1}-${playerIndex}-name`;
      } else if (field === 'info' || field === 'wl') {
        targetId = `${gameIndex}-${playerIndex}-name`;
      } else {
        targetId = `${gameIndex - 1}-${playerIndex}-${frameIndex}-${rollIndex}`;
      }
    }

    if (targetId) {
      const target = document.querySelector(`[data-cell-id="${targetId}"] input`);
      if (target) {
        target.focus();
        target.select();
      }
    }
  };

  const renderGame = (game, gameIndex, showHeader = false) => (
    <div key={gameIndex}>
      {showHeader && (
        <FrameNumberHeader
          visibleFrames={visibleFrames}
          settings={settings}
          nameColumnWidth={NAME_COLUMN_WIDTH}
          frameWidth={FRAME_WIDTH}
          eventName={eventName}
          onEventNameChange={onEventNameChange}
        />
      )}
      {game.players.map((player, pIdx) => (
        <div
          key={pIdx}
          style={{ marginTop: (pIdx === 0 && !showHeader) ? 0 : `-1px` }}
        >
          <SwapRow row={`game-${gameIndex}`}>
            {({ setRef, dragProps, handleProps }) => (
              <InputScoreRow
                player={player}
                gameIndex={gameIndex}
                playerIndex={pIdx}
                onNameChange={onNameChange}
                onInfoChange={onInfoChange}
                onWlChange={onWlChange}
                onRollChange={onRollChange}
                onNavigate={handleNavigate}
                visibleFrames={visibleFrames}
                settings={settings}
                nameColumnWidth={NAME_COLUMN_WIDTH}
                frameWidth={FRAME_WIDTH}
                isTeamMode={isTeamMode}
                rowRef={setRef}
                dragProps={dragProps}
                dragHandleProps={handleProps}
              />
            )}
          </SwapRow>
        </div>
      ))}
    </div>
  );

  const renderTeamGroup = (gameIndices) => (
    <div>
      {gameIndices.map((gi, idx) => (
        <div key={gi} style={{ marginTop: idx === 0 ? 0 : `-${settings.borderWidth}px` }}>
          {games[gi] && renderGame(games[gi], gi)}
        </div>
      ))}
    </div>
  );

  const renderTeamBlock = (gameIndices, teamIndex) => (
    <TeamBlockDrag key={teamIndex} teamIndex={teamIndex} onSwapTeams={onSwapTeams}>
      {({ gripProps }) => (
        <div>
          {/* The team's own details sit above its bowlers, the way a lineup card is read */}
          <TeamHandicapBar
            teamName={teamNames[teamIndex] || ''}
            onTeamNameChange={(name) => onTeamNameChange?.(teamIndex, name)}
            wl={teamWls[teamIndex] || ''}
            onWlChange={(value) => onTeamWlChange?.(teamIndex, value)}
            value={teamHandicaps[teamIndex] || ''}
            onChange={(value) => onTeamHandicapChange?.(teamIndex, value)}
            settings={settings}
            nameColumnWidth={NAME_COLUMN_WIDTH}
            frameWidth={FRAME_WIDTH}
            visibleFrames={visibleFrames}
            borderWidth={settings.borderWidth}
            teamIndex={teamIndex}
            showFrameNumbers={teamIndex === 0}
            onNavigate={handleNavigate}
            dragHandleProps={gripProps}
          />
          {gameIndices.map((gi, idx) => (
            <div
              key={gi}
              style={{
                marginTop: idx === 0 ? 0 : '-2px',
                borderTop: idx === 0 ? 'none' : '2px solid #475569'
              }}
            >
              {games[gi] && renderGame(games[gi], gi)}
            </div>
          ))}
        </div>
      )}
    </TeamBlockDrag>
  );

  // Every game stacks in one column so nothing needs a horizontal scroll
  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="w-full">
        {/* Team play has no header row of its own - its frame numbers ride on the first team's
            strip, and the event name has no input there */}
        {!teamLayout && (
          <FrameNumberHeader
            visibleFrames={visibleFrames}
            settings={settings}
            nameColumnWidth={NAME_COLUMN_WIDTH}
            frameWidth={FRAME_WIDTH}
            eventName={eventName}
            onEventNameChange={onEventNameChange}
          />
        )}
        {teamLayout
          ? teamLayout.map((gameIndices, teamIndex) => renderTeamBlock(gameIndices, teamIndex))
          : games.map((game, gi) => (
              <div key={gi} style={{ marginTop: `-1px` }}>
                {renderGame(game, gi)}
              </div>
            ))}
      </div>
    </DragDropContext>
  );
}
