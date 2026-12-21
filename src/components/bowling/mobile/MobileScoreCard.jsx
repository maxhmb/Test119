import React, { useEffect, useMemo, useState } from 'react';
import MobileBowlerInput from './MobileBowlerInput';
import FitScale from '../FitScale';
import BroadcastView from '../BroadcastView';
import { getVisibleFrames, withFrameScores } from '../broadcastData';
import { TEAM_LAYOUTS } from '../StatsCalculator';
import { getHandicap } from '../handicap';
import { getLaneSides } from '../laneSides';

// The scorekeeper's card: the broadcast itself, small, with a keypad under it for every bowler
// whose turn it is. The bowlers come straight from the turn order, so the card moves on to the
// next one the moment a frame is bowled out - and the arrows beside a name step back to any
// bowler on the sheet for a correction.
export default function MobileScoreCard({
  games = [],
  matchFormat = '1v1',
  settings,
  eventName = '',
  teamNames = [],
  teamWls = [],
  teamHandicaps = [],
  upGameIndexes = [],
  visibleFrameStart = 0,
  onFrameChange,
  onFlipLane,
  onClearScores,
}) {
  const teamLayout = TEAM_LAYOUTS[matchFormat];

  const gamesWithScores = useMemo(() => withFrameScores(games), [games]);
  const visibleFrames = useMemo(
    () => getVisibleFrames(visibleFrameStart, settings?.visibleFrameCount || 5),
    [visibleFrameStart, settings?.visibleFrameCount]
  );

  // The arrow above each name points at the lane that bowler is on, so the sides are worked out
  // here even when the board itself is not showing lane sides
  const laneSides = useMemo(
    () => getLaneSides(matchFormat, games, { ...settings, showLaneSide: true }),
    [matchFormat, games, settings]
  );

  // Once every frame is bowled nobody is up, so the whole sheet opens for corrections
  const liveIndexes = upGameIndexes.length ? upGameIndexes : games.map((_, index) => index);
  const liveKey = liveIndexes.join(',');

  // Browsing steps away from the bowler who is up; the moment the turn moves on it follows live
  const [browse, setBrowse] = useState(null);
  useEffect(() => {
    setBrowse(null);
  }, [liveKey]);

  const shownIndexes = browse || liveIndexes;
  const compact = shownIndexes.length > 1;

  // The arrows run right round the sheet - past the last bowler comes the first, and the other
  // way round - so any bowler is a tap away in either direction
  const stepBowler = (position, delta) => {
    const count = games.length;
    if (!count) return;
    const target = (shownIndexes[position] + delta + count) % count;
    if (target === shownIndexes[position]) return;
    const next = [...shownIndexes];
    const clash = next.findIndex((index, i) => i !== position && index === target);
    next[position] = target;
    // Two boxes never show the same bowler - they trade places instead
    if (clash >= 0) next[clash] = shownIndexes[position];
    setBrowse(next);
  };

  const teamLabel = (index) => {
    if (teamLayout) {
      const teamIndex = teamLayout.findIndex((list) => list.includes(index));
      return String(teamNames[teamIndex] || '').trim() || `Team #${teamIndex + 1}`;
    }
    const hdcp = getHandicap((games[index]?.players || [])[0] || {});
    return hdcp > 0 ? `HDCP ${hdcp}` : '';
  };

  return (
    <div>
      {/* What the stream is showing, shrunk to the phone - the same board, the same outline */}
      <div className="px-3 pt-2">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white px-1 py-1">
          <FitScale mode="width" center>
            <BroadcastView
              games={gamesWithScores}
              matchFormat={matchFormat}
              settings={settings}
              visibleFrames={visibleFrames}
              eventName={eventName}
              teamNames={teamNames}
              teamWls={teamWls}
              teamHandicaps={teamHandicaps}
              upGameIndexes={upGameIndexes}
            />
          </FitScale>
        </div>
      </div>

      <div className={`grid gap-2 px-3 py-2 ${compact ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {shownIndexes.map((index, position) => (
          <MobileBowlerInput
            key={index}
            gameIndex={index}
            player={(games[index]?.players || [])[0] || {}}
            label={teamLabel(index)}
            laneSide={laneSides[index]?.[0] || 'left'}
            compact={compact}
            turnKey={liveKey}
            onFrameChange={onFrameChange}
            onStepBowler={(delta) => stepBowler(position, delta)}
            onFlipLane={onFlipLane}
          />
        ))}
      </div>

      <div className="mx-3 mt-1 flex items-center justify-between gap-2">
        <p className="text-[11px] text-slate-400">Every ball saves straight to the broadcast.</p>
        {/* Wiping the sheet sits on the keypad screen too, so a new game is one tap away */}
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Clear every score on the sheet? Bowler names stay.')) onClearScores?.();
          }}
          className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 active:bg-slate-100"
        >
          Clear Scores
        </button>
      </div>
    </div>
  );
}
