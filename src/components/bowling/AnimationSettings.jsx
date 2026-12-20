import React from 'react';
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PinButton from './PinButton';

// How the broadcast behaves when scores land and when a game finishes
export default function AnimationSettings({ settings, onChange }) {
  const completeAnimation = settings.gameCompleteAnimation || 'none';
  const delay = settings.gameCompleteDelay ?? 0;

  return (
    <div className="space-y-3 pt-4 border-t">
      <Label className="text-sm text-slate-600 font-medium">Animations</Label>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">When a Game is Finished</Label>
          <PinButton settingKey="gameCompleteAnimation" />
        </div>
        <Select
          value={completeAnimation}
          onValueChange={(value) => onChange('gameCompleteAnimation', value)}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Off</SelectItem>
            <SelectItem value="erase">Erase &amp; Reveal (full game)</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-slate-400">
          Plays once the last frame is filled and rolls the broadcast out to all ten frames.
        </p>
      </div>

      {completeAnimation === 'erase' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs text-slate-500">Wait Before Playing</Label>
              <PinButton settingKey="gameCompleteDelay" />
            </div>
            <span className="text-xs text-slate-500">{delay}s</span>
          </div>
          <Slider
            value={[delay]}
            onValueChange={([value]) => onChange('gameCompleteDelay', value)}
            min={0}
            max={10}
            step={1}
          />
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">When a Score is Filled In</Label>
          <PinButton settingKey="scoreEntryAnimation" />
        </div>
        <Select
          value={settings.scoreEntryAnimation || 'none'}
          onValueChange={(value) => onChange('scoreEntryAnimation', value)}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Off</SelectItem>
            <SelectItem value="fade">Fade In</SelectItem>
            <SelectItem value="pop">Pop Up</SelectItem>
            <SelectItem value="fall">Fade and Fall In</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
