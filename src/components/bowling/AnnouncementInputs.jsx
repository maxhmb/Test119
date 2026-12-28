import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Megaphone, Play, Plus, X } from 'lucide-react';

// Whatever the broadcaster wants said that belongs to no bowler - an ad read, a word for a
// sponsor, a housekeeping note. Each line plays exactly as an introduction does: on the ticker
// when the ticker carries introductions, otherwise on the bar above the board.
export default function AnnouncementInputs({ announcements = [], onAdd, onChange, onRemove, onPlay }) {
  return (
    <div className="px-1.5 py-1 bg-white rounded-lg border border-slate-200 space-y-0.5">
      <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 leading-tight">
        <Megaphone className="w-3 h-3" />
        Announcements
        <Button
          size="icon"
          variant="ghost"
          className="h-5 w-5 ml-auto text-slate-500 hover:text-slate-800"
          onClick={() => onAdd?.()}
          title="Add an announcement"
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>

      {announcements.map((line) => (
        <div key={line.id} className="flex items-center gap-1">
          <Input
            value={line.text}
            onChange={(e) => onChange?.(line.id, e.target.value)}
            placeholder="An ad read, a word for a sponsor, a note..."
            className="h-6 text-[11px] px-1.5 flex-1 min-w-0"
          />
          <Button
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => onPlay?.(line.text)}
            disabled={!(line.text || '').trim()}
            title="Play this announcement"
          >
            <Play className="w-3 h-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6 shrink-0 text-slate-400 hover:text-slate-700"
            onClick={() => onRemove?.(line.id)}
            title="Remove this announcement"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}
