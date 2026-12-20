import React from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isSoloFormat } from './upNext';
import PinButton from './PinButton';

// Colour and blink speed for the outline on the bowler up, plus how head-to-head games bowl
export default function OutlineSettings({ settings, onChange, matchFormat }) {
  const outlineColor = settings.outlineColor || '#facc15';
  const outlineSpeed = settings.outlineSpeed || 1.2;
  const outlineWidth = settings.outlineWidth || 3;

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">Outline Color</Label>
          <PinButton settingKey="outlineColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={outlineColor}
            onChange={(e) => onChange('outlineColor', e.target.value)}
            className="w-10 h-8 p-1 cursor-pointer rounded border"
          />
          <Input
            type="text"
            value={outlineColor}
            onChange={(e) => onChange('outlineColor', e.target.value)}
            className="flex-1 font-mono text-xs"
            placeholder="#facc15"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-xs text-slate-500">Outline Thickness</Label>
            <PinButton settingKey="outlineWidth" />
          </div>
          <span className="text-xs text-slate-500">{outlineWidth}px</span>
        </div>
        <Slider
          value={[outlineWidth]}
          onValueChange={([value]) => onChange('outlineWidth', value)}
          min={1}
          max={10}
          step={1}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-xs text-slate-500">Blink Speed</Label>
            <PinButton settingKey="outlineSpeed" />
          </div>
          <span className="text-xs text-slate-500">{outlineSpeed.toFixed(1)}s</span>
        </div>
        <Slider
          value={[outlineSpeed]}
          onValueChange={([value]) => onChange('outlineSpeed', value)}
          min={0.2}
          max={3}
          step={0.1}
        />
      </div>

      {isSoloFormat(matchFormat) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Bowling Style (1v1)</Label>
            <PinButton settingKey="bowlingStyle" />
          </div>
          <Select
            value={settings.bowlingStyle || 'tournament'}
            onValueChange={(value) => onChange('bowlingStyle', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tournament">Tournament</SelectItem>
              <SelectItem value="regular">Regular</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}
