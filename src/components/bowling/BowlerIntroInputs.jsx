import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Megaphone, Play } from 'lucide-react';

// One row per named bowler - the note is typed here and played on the broadcast with its
// own play button, so nothing goes out until the operator is ready for it.
export default function BowlerIntroInputs({ games = [], gameCount = 2, onIntroChange, onPlay }) {
  const entries = [];
  games.slice(0, gameCount).forEach((game, gameIndex) => {
    (game.players || []).forEach((player, playerIndex) => {
      entries.push({ key: `${gameIndex}-${playerIndex}`, gameIndex, playerIndex, player });
    });
  });

  if (entries.length === 0) return null;

  return (
    <div className="px-1.5 py-1 bg-white rounded-lg border border-slate-200 space-y-0.5">
      <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight">
        <Megaphone className="w-3 h-3" />
        Bowler Introductions
      </div>

      {entries.map(({ key, gameIndex, playerIndex, player }) => (
        <div key={key} className="flex items-center gap-1">
          <span className="text-[10px] text-slate-500 w-16 shrink-0 truncate leading-tight">
            {player.name || `Bowler #${gameIndex + 1}`}
          </span>
          <Input
            value={player.intro || ''}
            onChange={(e) => onIntroChange?.(gameIndex, playerIndex, e.target.value)}
            placeholder="A sentence or two about this bowler..."
            className="h-6 text-[11px] px-1.5 flex-1 min-w-0"
          />
          <Button
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => onPlay?.(player.intro, player.name || `Bowler #${gameIndex + 1}`)}
            disabled={!(player.intro || '').trim()}
            title="Play this introduction"
          >
            <Play className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}
