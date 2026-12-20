import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart3, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { getParticipantStats, getParticipantMessage } from './participantStats';
import StatCatalogList from './StatCatalogList';

// The stats worth showing right now, plus a drawer holding every stat in the game
export default function StatsControlPanel({ model, recommendations = [], onShowStat }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState('');

  // Opening the drawer lands straight on the bowler or team the best stat of the moment is
  // about, so it opens on the interesting one instead of an empty picker
  const toggleDrawer = () => {
    if (!drawerOpen) {
      const topOwner = recommendations[0]?.owners?.[0];
      if (topOwner) setSelectedKey(topOwner);
    }
    setDrawerOpen(!drawerOpen);
  };

  const participants = [...(model?.bowlers || []), ...(model?.teams || [])];
  const selected = participants.find((participant) => participant.key === selectedKey) || null;
  const allStats = selected ? getParticipantStats(selected) : [];
  const suggested = recommendations.slice(0, 5);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <BarChart3 className="w-3.5 h-3.5 text-slate-600" />
        <h3 className="font-semibold text-slate-800 text-xs">Show Stats</h3>
      </div>

      {suggested.length === 0 && (
        <p className="text-xs text-slate-500">Enter a few frames and the best stats will be suggested here</p>
      )}

      <div className="flex flex-wrap gap-1">
        {suggested.map((rec) => (
          <Button
            key={rec.id}
            variant="outline"
            onClick={() => onShowStat(rec.message, rec.owners)}
            className="h-6 max-w-full px-2 text-[10px] justify-start hover:bg-indigo-50"
          >
            <Sparkles className="w-3 h-3 mr-1 text-indigo-500 shrink-0" />
            <span className="truncate">{rec.message}</span>
          </Button>
        ))}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={toggleDrawer}
        className="h-6 px-1 text-[10px] text-slate-600 hover:bg-slate-100"
      >
        {drawerOpen ? <ChevronUp className="w-3 h-3 mr-1" /> : <ChevronDown className="w-3 h-3 mr-1" />}
        All Stats
      </Button>

      {drawerOpen && (
        <div className="space-y-1.5">
          <Select value={selectedKey} onValueChange={setSelectedKey}>
            <SelectTrigger className="h-7 w-56 text-xs">
              <SelectValue placeholder="Pick a bowler or team" />
            </SelectTrigger>
            <SelectContent>
              {participants.map((participant) => (
                <SelectItem key={participant.key} value={participant.key} className="text-xs">
                  {participant.isTeam ? `Team - ${participant.name}` : (participant.fullName || participant.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selected && (
            <div className="grid grid-cols-2 gap-1">
              {allStats.map((stat) => (
                <Button
                  key={stat.type}
                  variant="outline"
                  onClick={() => onShowStat(getParticipantMessage(selected, stat.type), [selected.key])}
                  className="justify-between h-5 px-1.5 hover:bg-indigo-50"
                >
                  <span className="text-[10px]">{stat.label}</span>
                  <span className="text-[10px] font-bold ml-1">{stat.value}</span>
                </Button>
              ))}
            </div>
          )}

          {/* Everything else the app can say, with its wording editable */}
          <StatCatalogList />
        </div>
      )}
    </div>
  );
}
