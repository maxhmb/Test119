import React, { useState } from 'react';
import MobileScoreCard from './mobile/MobileScoreCard';
import MobileSetupTab from './mobile/MobileSetupTab';
import MobileDesignTab from './mobile/MobileDesignTab';
import StatsControlPanel from './StatsControlPanel';
import PinnedSettingsBar from './PinnedSettingsBar';

// The scorekeeper's phone runs the whole desk - the balls, the setup and the look - so it is
// split into four tabs that each fit a thumb: the keypad, the card, the appearance, the stats
const TABS = [
  { id: 'score', label: 'Score' },
  { id: 'setup', label: 'Setup' },
  { id: 'design', label: 'Design' },
  { id: 'stats', label: 'Stats' },
];

export default function MobileScoreView({
  games = [],
  matchFormat = '1v1',
  settings,
  eventName = '',
  teamNames = [],
  teamWls = [],
  teamHandicaps = [],
  tickerText = '',
  upGameIndexes = [],
  visibleFrameStart = 0,
  matchModel,
  recommendations = [],
  onFrameChange,
  onNameChange,
  onInfoChange,
  onWlChange,
  onIntroChange,
  onPlayIntro,
  onTeamNameChange,
  onTeamWlChange,
  onTeamHandicapChange,
  onSettingsChange,
  onFlipLane,
  onFormatChange,
  gameType = 'duckpin',
  onGameTypeChange,
  onEventNameChange,
  onTickerTextChange,
  onClearScores,
  onClearScoresAndNames,
  onClearEverything,
  onShowStat,
}) {
  const [tab, setTab] = useState('score');

  if (!games.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6 text-center">
        <p className="text-sm font-semibold text-slate-600">
          No game is being broadcast yet. Start one from Pinpoint on the streaming phone.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" style={{ fontFamily: settings?.fontFamily }}>
      <header
        className="sticky top-0 z-20 bg-white border-b border-slate-200"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-slate-500">Scorekeeper</p>
            <p className="text-sm font-bold text-slate-800 truncate">{eventName || 'Pinpoint Live'}</p>
          </div>
          <span className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-semibold text-emerald-600">LIVE</span>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 px-2 pb-2">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={`h-8 rounded-md text-[11px] font-semibold transition-colors ${
                tab === entry.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </header>

      <div className="pb-24">
        {tab === 'score' && (
          <MobileScoreCard
            games={games}
            matchFormat={matchFormat}
            settings={settings}
            eventName={eventName}
            teamNames={teamNames}
            teamWls={teamWls}
            teamHandicaps={teamHandicaps}
            upGameIndexes={upGameIndexes}
            visibleFrameStart={visibleFrameStart}
            onFrameChange={onFrameChange}
            onFlipLane={onFlipLane}
            onClearScores={onClearScores}
          />
        )}

        {tab === 'setup' && (
          <MobileSetupTab
            games={games}
            matchFormat={matchFormat}
            eventName={eventName}
            tickerText={tickerText}
            teamNames={teamNames}
            teamWls={teamWls}
            teamHandicaps={teamHandicaps}
            onFormatChange={onFormatChange}
            gameType={gameType}
            onGameTypeChange={onGameTypeChange}
            onEventNameChange={onEventNameChange}
            onTickerTextChange={onTickerTextChange}
            onTeamNameChange={onTeamNameChange}
            onTeamWlChange={onTeamWlChange}
            onTeamHandicapChange={onTeamHandicapChange}
            onNameChange={onNameChange}
            onInfoChange={onInfoChange}
            onWlChange={onWlChange}
            onIntroChange={onIntroChange}
            onPlayIntro={onPlayIntro}
            onClearScores={onClearScores}
            onClearScoresAndNames={onClearScoresAndNames}
            onClearEverything={onClearEverything}
          />
        )}

        {tab === 'design' && (
          <MobileDesignTab
            settings={settings}
            onSettingsChange={onSettingsChange}
            matchFormat={matchFormat}
          />
        )}

        {tab === 'stats' && (
          <div className="m-3 rounded-xl border border-slate-200 bg-white p-3">
            <StatsControlPanel
              model={matchModel}
              recommendations={recommendations}
              onShowStat={onShowStat}
            />
          </div>
        )}
      </div>

      {/* The pinned settings, always a thumb away at the foot of the phone */}
      {settings?.pinnedSettings?.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-20 overflow-x-auto border-t border-slate-200 bg-white px-2 py-1.5"
          style={{ paddingBottom: 'calc(0.375rem + env(safe-area-inset-bottom))' }}
        >
          <div className="flex min-w-max items-center gap-1">
            <PinnedSettingsBar settings={settings} onSettingsChange={onSettingsChange} />
          </div>
        </div>
      )}
    </div>
  );
}
