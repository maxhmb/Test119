import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import BowlerIntroInputs from '../BowlerIntroInputs';
import { MATCH_FORMATS } from '../matchFormats';
import { GAME_TYPE_OPTIONS } from '../gameRules';
import { TEAM_LAYOUTS } from '../StatsCalculator';

// Everything the streamer types before a ball is thrown, laid out for one hand: the format,
// the event, the teams and every bowler's name, W-L and handicap
function Card({ title, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3">
      {title && (
        <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">{title}</h3>
      )}
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

export default function MobileSetupTab({
  games = [],
  matchFormat,
  eventName = '',
  tickerText = '',
  teamNames = [],
  teamWls = [],
  teamHandicaps = [],
  onFormatChange,
  gameType = 'duckpin',
  onGameTypeChange,
  onEventNameChange,
  onTickerTextChange,
  onTeamNameChange,
  onTeamWlChange,
  onTeamHandicapChange,
  onNameChange,
  onInfoChange,
  onWlChange,
  onIntroChange,
  onPlayIntro,
  onClearScores,
  onClearScoresAndNames,
  onClearEverything,
}) {
  const teamLayout = TEAM_LAYOUTS[matchFormat];
  const teamCount = teamLayout ? teamLayout.length : 0;

  return (
    <div className="space-y-3 p-3">
      <Card title="Match">
        <Select value={matchFormat} onValueChange={onFormatChange}>
          <SelectTrigger className="h-9 w-full text-xs font-semibold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(MATCH_FORMATS).map(([key, val]) => (
              <SelectItem key={key} value={key}>{val.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Duckpins or ten-pins - a switch clears the scores, as a frame is given a different
            number of balls in each */}
        <Select value={gameType} onValueChange={onGameTypeChange}>
          <SelectTrigger className="h-9 w-full text-xs font-semibold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GAME_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          value={eventName}
          onChange={(e) => onEventNameChange?.(e.target.value)}
          placeholder="Event name"
          className="h-9 text-xs"
        />
        <Input
          value={tickerText}
          onChange={(e) => onTickerTextChange?.(e.target.value)}
          placeholder="Ticker text (high scores, updates, announcements...)"
          className="h-9 text-xs"
        />
      </Card>

      {teamCount > 0 && (
        <Card title="Teams">
          <div className="flex items-center gap-1.5 pl-4">
            <span className="flex-1 text-[10px] text-slate-400">Name</span>
            <span className="w-14 shrink-0 text-[10px] text-slate-400">W-L</span>
            <span className="w-16 shrink-0 text-right text-[10px] text-slate-400">HDCP</span>
          </div>
          {Array.from({ length: teamCount }, (_, index) => (
            <div key={index} className="flex items-center gap-1.5">
              <span className="w-4 shrink-0 text-[10px] text-slate-400">{index + 1}</span>
              <Input
                value={teamNames[index] || ''}
                onChange={(e) => onTeamNameChange?.(index, e.target.value)}
                placeholder="Team Name"
                className="h-8 flex-1 min-w-0 text-xs font-semibold"
              />
              <Input
                value={teamWls[index] || ''}
                onChange={(e) => onTeamWlChange?.(index, e.target.value)}
                placeholder="W-L"
                className="h-8 w-14 shrink-0 text-xs"
              />
              <Input
                value={teamHandicaps[index] || ''}
                onChange={(e) => onTeamHandicapChange?.(index, e.target.value.replace(/\D/g, ''))}
                placeholder="HDCP"
                inputMode="numeric"
                className="h-8 w-16 shrink-0 text-right text-xs font-semibold"
              />
            </div>
          ))}
        </Card>
      )}

      <Card title="Bowlers">
        {!teamLayout && (
          <div className="flex items-center gap-1.5 pl-4">
            <span className="flex-1 text-[10px] text-slate-400">Name</span>
            <span className="w-14 shrink-0 text-[10px] text-slate-400">W-L</span>
            <span className="w-16 shrink-0 text-right text-[10px] text-slate-400">HDCP</span>
          </div>
        )}
        {games.map((game, index) => {
          const player = (game.players || [])[0] || {};
          return (
            <div key={index} className="flex items-center gap-1.5">
              <span className="w-4 shrink-0 text-[10px] text-slate-400">{index + 1}</span>
              <Input
                value={player.name || ''}
                onChange={(e) => onNameChange?.(index, 0, e.target.value)}
                placeholder={`Bowler #${index + 1}`}
                className="h-8 flex-1 min-w-0 text-xs font-semibold"
              />
              {/* In team play the W-L and handicap belong to the team strip, the same as the board */}
              {!teamLayout && (
                <>
                  <Input
                    value={player.wl || ''}
                    onChange={(e) => onWlChange?.(index, 0, e.target.value)}
                    placeholder="W-L"
                    className="h-8 w-14 shrink-0 text-xs"
                  />
                  <Input
                    value={player.info || ''}
                    onChange={(e) => onInfoChange?.(index, 0, e.target.value.replace(/\D/g, ''))}
                    placeholder="HDCP"
                    inputMode="numeric"
                    className="h-8 w-16 shrink-0 text-right text-xs font-semibold"
                  />
                </>
              )}
            </div>
          );
        })}
      </Card>

      <BowlerIntroInputs
        games={games}
        gameCount={games.length}
        onIntroChange={onIntroChange}
        onPlay={onPlayIntro}
      />

      <Card title="Clear">
        <Button variant="outline" size="sm" className="w-full h-9 text-xs" onClick={onClearScores}>
          Clear Scores
        </Button>
        <Button variant="outline" size="sm" className="w-full h-9 text-xs" onClick={onClearScoresAndNames}>
          Clear Scores + Names
        </Button>
        <Button variant="outline" size="sm" className="w-full h-9 text-xs" onClick={onClearEverything}>
          Clear All
        </Button>
      </Card>
    </div>
  );
}
