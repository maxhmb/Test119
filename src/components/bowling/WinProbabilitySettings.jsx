import React from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import PinButton from './PinButton';

// Every control for the win probability band: what it shows, how tall it is, how it is coloured
// and how the names and percentages read on top of it
export default function WinProbabilitySettings({ settings, updateSetting }) {
  return (
    <div className="space-y-3 pt-4 border-t">
      <Label className="text-sm text-slate-600 font-medium">Win Probability</Label>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.showWinProbability ?? false}
          onChange={(e) => updateSetting('showWinProbability', e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="text-xs text-slate-600">Win Probability Bar</span>
        <PinButton settingKey="showWinProbability" />
      </label>
      <p className="text-[11px] text-slate-400 leading-snug">
        Reads each side's chance to finish in front from the pins already bowled and the frames still to come.
      </p>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.winProbabilityDecimals ?? false}
          onChange={(e) => updateSetting('winProbabilityDecimals', e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="text-xs text-slate-600">Show Tenths of a Percent (63.4%)</span>
      </label>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.winProbabilityBold ?? false}
          onChange={(e) => updateSetting('winProbabilityBold', e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="text-xs text-slate-600">Win Probability Bold</span>
      </label>

      {/* Size of the numbers and names */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">Win Probability Size</Label>
          <span className="text-xs font-medium text-slate-700">
            {settings.winProbabilityFontSize > 0 ? `${settings.winProbabilityFontSize}px` : 'Default'}
          </span>
        </div>
        <Slider
          value={[settings.winProbabilityFontSize || 0]}
          onValueChange={([value]) => updateSetting('winProbabilityFontSize', value)}
          min={0}
          max={24}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">
          Sets the whole bar - the names, the percentages and the WIN PROB label. Default reads 11px on a wide board and 9px on the head to head and eight bowler bands, where the strip sits tightest.
        </p>
      </div>

      {/* How thick the moving bar itself is - the WIN PROB block keeps the full height */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">Moving Bar Height</Label>
          <span className="text-xs font-medium text-slate-700">
            {settings.winProbabilityBarThickness ? `${settings.winProbabilityBarThickness}px` : 'Full'}
          </span>
        </div>
        <Slider
          value={[settings.winProbabilityBarThickness || 0]}
          onValueChange={([value]) => updateSetting('winProbabilityBarThickness', value)}
          min={0}
          max={40}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">
          The coloured bar's own thickness, held in the middle of the strip. Full matches the strip's height.
        </p>
      </div>

      {/* How round the bar's ends are */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">Bar Roundness</Label>
          <span className="text-xs font-medium text-slate-700">{settings.winProbabilityRadius ?? 7}px</span>
        </div>
        <Slider
          value={[settings.winProbabilityRadius ?? 7]}
          onValueChange={([value]) => updateSetting('winProbabilityRadius', value)}
          min={0}
          max={24}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">
          Zero squares off the ends, higher values round them right up to a full pill.
        </p>
      </div>

      {/* How tall the middle block stands inside the bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-slate-500">WIN PROB Block Height</Label>
          <span className="text-xs font-medium text-slate-700">
            {settings.winProbabilityBlockHeight ? `${settings.winProbabilityBlockHeight}px` : 'Full'}
          </span>
        </div>
        <Slider
          value={[settings.winProbabilityBlockHeight || 0]}
          onValueChange={([value]) => updateSetting('winProbabilityBlockHeight', value)}
          min={0}
          max={40}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">
          Gives the middle block a height of its own, so a shorter bar leaves it standing proud of the meter.
        </p>
      </div>

      {/* One colour per side - the two arms then read as the two teams */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.winProbabilitySideColors ?? true}
          onChange={(e) => updateSetting('winProbabilitySideColors', e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="text-xs text-slate-600">Colour Each Side Of The Bar</span>
      </label>

      {settings.winProbabilitySideColors && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-20">Left Side</span>
            <Input
              type="text"
              value={settings.winProbabilityLeftColor || '#3b82f6'}
              onChange={(e) => updateSetting('winProbabilityLeftColor', e.target.value)}
              className="flex-1 font-mono text-sm"
              placeholder="#3b82f6"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-20">Right Side</span>
            <Input
              type="text"
              value={settings.winProbabilityRightColor || '#ef4444'}
              onChange={(e) => updateSetting('winProbabilityRightColor', e.target.value)}
              className="flex-1 font-mono text-sm"
              placeholder="#ef4444"
            />
          </div>
        </div>
      )}
      <p className="text-[10px] text-slate-400">
        Names and percentages turn white on their own side's colour.
      </p>

      {/* Where the names and percentages sit inside each side of the bar */}
      <div className="space-y-2">
        <Label className="text-xs text-slate-500">Win Prob Text Alignment</Label>
        <Select
          value={settings.winProbabilityTextAlign || 'center'}
          onValueChange={(value) => updateSetting('winProbabilityTextAlign', value)}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="block">Beside The Middle</SelectItem>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="center">Center</SelectItem>
            <SelectItem value="right">Right</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-[10px] text-slate-400">
          Left, Center and Right place the text inside its own side of the bar.
        </p>
      </div>

      {/* A solid ring around the names and percentages */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.winProbabilityOutline ?? false}
          onChange={(e) => updateSetting('winProbabilityOutline', e.target.checked)}
          className="rounded border-slate-300"
        />
        <span className="text-xs text-slate-600">Outline The Names & Percentages</span>
      </label>

      {settings.winProbabilityOutline && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 w-20">Outline Colour</span>
            <Input
              type="text"
              value={settings.winProbabilityOutlineColor || '#1e293b'}
              onChange={(e) => updateSetting('winProbabilityOutlineColor', e.target.value)}
              className="flex-1 font-mono text-sm"
              placeholder="#1e293b"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-slate-500">Outline Thickness</Label>
              <span className="text-xs font-medium text-slate-700">
                {(settings.winProbabilityOutlineWidth ?? 0.7).toFixed(1)}px
              </span>
            </div>
            <Slider
              value={[settings.winProbabilityOutlineWidth ?? 0.7]}
              onValueChange={([value]) => updateSetting('winProbabilityOutlineWidth', value)}
              min={0.1}
              max={4}
              step={0.1}
              className="w-full"
            />
            <p className="text-[10px] text-slate-400">
              Fractions of a pixel suit small type - the ring is drawn on both sides, so half a pixel reads as a fine hairline.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
