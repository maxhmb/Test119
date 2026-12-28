import React, { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Palette, Type, Save, Trash2, RotateCcw } from 'lucide-react';
import BoldTextSettings from './BoldTextSettings';
import OutlineSettings from './OutlineSettings';
import AnimationSettings from './AnimationSettings';
import WinProbabilitySettings from './WinProbabilitySettings';
import { getWordingMap, replaceWording } from './statWording';
import PinButton from './PinButton';
import { PinContext, FONTS } from './pinnedSettings';
import { getPairCount, isSoloFormat } from './upNext';

const DEFAULT_SETTINGS = {
  // Which bowling the sheet scores - resetting the look leaves the game alone
  gameType: 'duckpin',
  backgroundColor: '#ffffff',
  borderColor: '#1e293b',
  textColor: '#1e293b',
  fontFamily: 'Inter, sans-serif',
  // Not offered in the panel any more, but the score input sheet still reads it
  fontSize: 14,
  borderWidth: 2,
  playerNameSize: 13,
  playerNameBold: false,
  fitNameColumn: false,
  playerInfoSize: 12,
  playerInfoColor: '#000000',
  playerInfoBold: false,
  frameNumberSize: 12,
  frameNumberColor: '#ffffff',
  frameNumberBold: false,
  frameScoreSize: 13,
  frameScoreBold: false,
  nameAlignment: 'left',
  pageBackgroundColor: '#e2e8f0',
  tickerBackgroundColor: '#1e293b',
  tickerTextColor: '#ffffff',
  tickerHeight: 0,
  tickerFontSize: 0,
  tickerSpeed: 50,
  tickerBold: true,
  highlightStrikesSpares: true,
  strikeColor: '#ef4444',
  spareColor: '#3b82f6',
  keepHighlightAfterScore: true,
  visibleFrameCount: 10,
  showTotalColumn: true,
  lockFrameShape: false,
  highlightActiveGame: false,
  outlineColor: '#facc15',
  outlineSpeed: 2,
  outlineWidth: 4,
  bowlingStyle: 'tournament',
  showLaneSide: true,
  // Both bowlers of a match on the approach together, one on each lane
  simultaneousPlay: false,
  // How many lane pairs the venue has - a pair is two bowlers, so one pair means two arrows
  pairsInUse: 2,
  laneSideStart: 'left',
  // Per pair overrides, written when an arrow is clicked on the board
  laneSideStarts: {},
  showWinProbability: true,
  winProbabilityDecimals: false,
  // Left at Default, the band picks its own size for the format it sits on
  winProbabilityFontSize: 0,
  winProbabilityBold: true,
  winProbabilitySquareHeight: 14,
  winProbabilityBarThickness: 4,
  winProbabilityRadius: 7,
  winProbabilityBlockHeight: 0,
  winProbabilitySideColors: true,
  winProbabilityTextAlign: 'center',
  winProbabilityOutline: true,
  winProbabilityOutlineColor: '#1e293b',
  winProbabilityOutlineWidth: 0.7,
  winProbabilityLeftColor: '#3b82f6',
  winProbabilityRightColor: '#ef4444',
  lockTickerToBottom: true,
  barsAbove: ['frames'],
  barsBelow: ['winProbability', 'ticker'],
  teamNameSize: 16,
  teamNameBold: true,
  totalSize: 13,
  totalBold: true,
  hdcpBold: true,
  lockPopupToBottom: true,
  statPopupFontFamily: 'Inter, sans-serif',
  statPopupDirection: 'top',
  statPopupAlignment: 'center',
  statPopupDuration: 5,
  statOnTicker: true,
  introAlignment: 'center',
  introDirection: 'top',
  introOnTicker: true,
  gameCompleteAnimation: 'erase',
  gameCompleteDelay: 0,
  scoreEntryAnimation: 'pop',
  autoStatEnabled: true,
  totalsAutoPlay: false,
  pinnedSettings: [
    'bowlingStyle',
    'showLaneSide',
    'simultaneousPlay',
    'pairsInUse',
    'autoStatEnabled',
    'totalsAutoPlay',
    'showWinProbability'
  ]
};

export default function CustomizationPanel({ settings, onSettingsChange, matchFormat }) {
  const [presets, setPresets] = useState([]);
  const [presetName, setPresetName] = useState('');

  // What every thumb tack in the panel writes to - the top bar reads the same list
  const pinned = settings.pinnedSettings || [];
  const pin = {
    pinned,
    toggle: (key) => onSettingsChange({
      ...settings,
      pinnedSettings: pinned.includes(key)
        ? pinned.filter((entry) => entry !== key)
        : [...pinned, key]
    })
  };

  useEffect(() => {
    const saved = localStorage.getItem('bowlingPresets');
    if (saved) {
      setPresets(JSON.parse(saved));
    }
  }, []);

  const savePreset = () => {
    if (!presetName.trim()) return;
    // A preset carries the stat wording along with the appearance
    const newPreset = { name: presetName, settings: { ...settings }, wording: getWordingMap() };
    const updated = [...presets, newPreset];
    setPresets(updated);
    localStorage.setItem('bowlingPresets', JSON.stringify(updated));
    setPresetName('');
  };

  const loadPreset = (preset) => {
    if (preset.wording) replaceWording(preset.wording);
    onSettingsChange(preset.settings);
  };

  const deletePreset = (index) => {
    const updated = presets.filter((_, i) => i !== index);
    setPresets(updated);
    localStorage.setItem('bowlingPresets', JSON.stringify(updated));
  };

  const updateSetting = (key, value) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  // The border and the board's text are one colour - picking either sets both
  const updateColorAndText = (value) => {
    onSettingsChange({ ...settings, borderColor: value, textColor: value });
  };

  return (
    <PinContext.Provider value={pin}>
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-slate-600" />
          <h3 className="font-semibold text-slate-800">Customize Appearance</h3>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onSettingsChange(DEFAULT_SETTINGS)}
          title="Reset to Defaults"
        >
          <RotateCcw className="w-4 h-4 mr-1" />
          Reset
        </Button>
      </div>

      {/* Page Background Color */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Page Background Color</Label>
          <PinButton settingKey="pageBackgroundColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={settings.pageBackgroundColor || '#e2e8f0'}
            onChange={(e) => updateSetting('pageBackgroundColor', e.target.value)}
            className="w-12 h-10 p-1 cursor-pointer rounded-lg border-2"
          />
          <Input
            type="text"
            value={settings.pageBackgroundColor || '#e2e8f0'}
            onChange={(e) => updateSetting('pageBackgroundColor', e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#e2e8f0"
          />
        </div>
      </div>

      {/* Scoreboard Background Color */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Scoreboard Background Color</Label>
          <PinButton settingKey="backgroundColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={settings.backgroundColor}
            onChange={(e) => updateSetting('backgroundColor', e.target.value)}
            className="w-12 h-10 p-1 cursor-pointer rounded-lg border-2"
          />
          <Input
            type="text"
            value={settings.backgroundColor}
            onChange={(e) => updateSetting('backgroundColor', e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#ffffff"
          />
        </div>
      </div>

      {/* Border & Text Color - one colour drives the borders and the board's text */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Border &amp; Text Color</Label>
          <PinButton settingKey="borderColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={settings.borderColor}
            onChange={(e) => updateColorAndText(e.target.value)}
            className="w-12 h-10 p-1 cursor-pointer rounded-lg border-2"
          />
          <Input
            type="text"
            value={settings.borderColor}
            onChange={(e) => updateColorAndText(e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#000000"
          />
        </div>
      </div>

      {/* Font Family */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-slate-500" />
            <Label className="text-sm text-slate-600">Font Family</Label>
          </div>
          <PinButton settingKey="fontFamily" />
        </div>
        <Select
          value={settings.fontFamily}
          onValueChange={(value) => updateSetting('fontFamily', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select font" />
          </SelectTrigger>
          <SelectContent>
            {FONTS.map((font) => (
              <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                {font.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Border Width */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Border Width</Label>
            <PinButton settingKey="borderWidth" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.borderWidth}px</span>
        </div>
        <Slider
          value={[settings.borderWidth]}
          onValueChange={([value]) => updateSetting('borderWidth', value)}
          min={1}
          max={6}
          step={1}
          className="w-full"
        />
      </div>

      {/* Player Name Size */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Bowler Name Size</Label>
            <PinButton settingKey="playerNameSize" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.playerNameSize || 14}px</span>
        </div>
        <Slider
          value={[settings.playerNameSize || 14]}
          onValueChange={([value]) => updateSetting('playerNameSize', value)}
          min={10}
          max={28}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">
          Also sets the size of the stat popup and the event name.
        </p>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.fitNameColumn || false}
            onChange={(e) => updateSetting('fitNameColumn', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-600">Shrink the Name Column to Fit the Longest Name</span>
          <PinButton settingKey="fitNameColumn" />
        </label>
        <p className="text-[10px] text-slate-400">
          The column narrows to the longest name, W-L and handicap on the board, so no blank
          space trails the widest one.
        </p>
      </div>

      {/* Player Info Color */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Bowler Info Color (W-L, HDCP)</Label>
          <PinButton settingKey="playerInfoColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={settings.playerInfoColor || '#000000'}
            onChange={(e) => updateSetting('playerInfoColor', e.target.value)}
            className="w-12 h-10 p-1 cursor-pointer rounded-lg border-2"
          />
          <Input
            type="text"
            value={settings.playerInfoColor || '#000000'}
            onChange={(e) => updateSetting('playerInfoColor', e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#000000"
          />
        </div>
      </div>

      {/* Visible Frame Count */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Visible Frames (Broadcast)</Label>
            <PinButton settingKey="visibleFrameCount" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.visibleFrameCount || 5}</span>
        </div>
        <Slider
          value={[settings.visibleFrameCount || 5]}
          onValueChange={([value]) => updateSetting('visibleFrameCount', value)}
          min={3}
          max={10}
          step={1}
          className="w-full"
        />
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.lockFrameShape || false}
            onChange={(e) => updateSetting('lockFrameShape', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-600">Lock Frames as Even Boxes</span>
          <PinButton settingKey="lockFrameShape" />
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showTotalColumn || false}
            onChange={(e) => updateSetting('showTotalColumn', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-600">Always Show the TOTAL Box (even without HDCP, and on team bars)</span>
          <PinButton settingKey="showTotalColumn" />
        </label>
      </div>

      {/* Frame Number Size */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Frame Number Size</Label>
            <PinButton settingKey="frameNumberSize" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.frameNumberSize || 12}px</span>
        </div>
        <Slider
          value={[settings.frameNumberSize || 12]}
          onValueChange={([value]) => updateSetting('frameNumberSize', value)}
          min={8}
          max={20}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">The event and team names follow this size too.</p>
      </div>

      {/* How tall the frame number strip is - the type keeps its size */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Frame Number Bar Height</Label>
            <PinButton settingKey="frameNumberBarHeight" />
          </div>
          <span className="text-sm font-medium text-slate-700">
            {settings.frameNumberBarHeight > 0 ? `${settings.frameNumberBarHeight}px` : 'Auto'}
          </span>
        </div>
        <Slider
          value={[settings.frameNumberBarHeight || 0]}
          onValueChange={([value]) => updateSetting('frameNumberBarHeight', value)}
          min={0}
          max={40}
          step={1}
          className="w-full"
        />
        <p className="text-[10px] text-slate-400">Auto sits one pixel taller than the frame numbers.</p>
      </div>

      {/* HDCP & TOTAL Size - one size for both cells of the HDCP bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">HDCP &amp; TOTAL Size</Label>
            <PinButton settingKey="totalSize" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.totalSize || 14}px</span>
        </div>
        <Slider
          value={[settings.totalSize || 14]}
          onValueChange={([value]) => updateSetting('totalSize', value)}
          min={8}
          max={24}
          step={1}
          className="w-full"
        />
      </div>

      {/* Frame Number / Team Name Color */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Frame Number / Team Name Color</Label>
          <PinButton settingKey="frameNumberColor" />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="color"
            value={settings.frameNumberColor || '#ffffff'}
            onChange={(e) => updateSetting('frameNumberColor', e.target.value)}
            className="w-12 h-10 p-1 cursor-pointer rounded-lg border-2"
          />
          <Input
            type="text"
            value={settings.frameNumberColor || '#ffffff'}
            onChange={(e) => updateSetting('frameNumberColor', e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#ffffff"
          />
        </div>
      </div>

      {/* Frame Score Size */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Label className="text-sm text-slate-600">Frame Score Size</Label>
            <PinButton settingKey="frameScoreSize" />
          </div>
          <span className="text-sm font-medium text-slate-700">{settings.frameScoreSize || 13}px</span>
        </div>
        <Slider
          value={[settings.frameScoreSize || 13]}
          onValueChange={([value]) => updateSetting('frameScoreSize', value)}
          min={10}
          max={24}
          step={1}
          className="w-full"
        />
      </div>

      <BoldTextSettings settings={settings} onChange={updateSetting} />

      {/* Current Bowler Outline */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Current Bowler</Label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.highlightActiveGame || false}
            onChange={(e) => updateSetting('highlightActiveGame', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-600">Blinking Outline on the Bowler Up</span>
          <PinButton settingKey="highlightActiveGame" />
        </label>
        {settings.highlightActiveGame && (
          <OutlineSettings settings={settings} onChange={updateSetting} matchFormat={matchFormat} />
        )}

        {isSoloFormat(matchFormat) && (
          <>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.simultaneousPlay ?? false}
                onChange={(e) => updateSetting('simultaneousPlay', e.target.checked)}
                className="rounded border-slate-300"
              />
              <span className="text-sm text-slate-600">Both Bowlers Bowl Side by Side</span>
              <PinButton settingKey="simultaneousPlay" />
            </label>
            <p className="text-[11px] text-slate-400 leading-snug">
              In a head to head match both sides step up together: the two rows light up at once, and the arrows put the top bowler on the left lane and the bottom bowler on the right.
            </p>
          </>
        )}

        {getPairCount(matchFormat) > 1 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-slate-500">Lane Pairs in Use</Label>
              <PinButton settingKey="pairsInUse" />
            </div>
            <Select
              value={String(settings.pairsInUse ?? 2)}
              onValueChange={(value) => updateSetting('pairsInUse', Number(value))}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 Pair (two bowlers)</SelectItem>
                <SelectItem value="2">2 Pairs (four bowlers)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[11px] text-slate-400 leading-snug">
              One pair puts two bowlers on the lanes and the pairs take turns; two pairs put four on.
            </p>
          </div>
        )}
      </div>

      {/* Strike/Spare Highlighting */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Strike/Spare Highlighting</Label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.highlightStrikesSpares || false}
            onChange={(e) => updateSetting('highlightStrikesSpares', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-sm text-slate-600">Highlight Strikes & Spares</span>
          <PinButton settingKey="highlightStrikesSpares" />
        </label>
        {settings.highlightStrikesSpares && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-slate-500">Strike Color</Label>
                <PinButton settingKey="strikeColor" />
              </div>
              <div className="flex gap-2 items-center">
                <Input
                  type="color"
                  value={settings.strikeColor || '#ef4444'}
                  onChange={(e) => updateSetting('strikeColor', e.target.value)}
                  className="w-10 h-8 p-1 cursor-pointer rounded border"
                />
                <Input
                  type="text"
                  value={settings.strikeColor || '#ef4444'}
                  onChange={(e) => updateSetting('strikeColor', e.target.value)}
                  className="flex-1 font-mono text-xs"
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-slate-500">Spare Color</Label>
                <PinButton settingKey="spareColor" />
              </div>
              <div className="flex gap-2 items-center">
                <Input
                  type="color"
                  value={settings.spareColor || '#3b82f6'}
                  onChange={(e) => updateSetting('spareColor', e.target.value)}
                  className="w-10 h-8 p-1 cursor-pointer rounded border"
                />
                <Input
                  type="text"
                  value={settings.spareColor || '#3b82f6'}
                  onChange={(e) => updateSetting('spareColor', e.target.value)}
                  className="flex-1 font-mono text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.keepHighlightAfterScore || false}
                onChange={(e) => updateSetting('keepHighlightAfterScore', e.target.checked)}
                className="rounded border-slate-300"
              />
              <span className="text-sm text-slate-600">Keep highlight after score fills in</span>
              <PinButton settingKey="keepHighlightAfterScore" />
            </label>
          </>
        )}
      </div>

      {/* Name Alignment */}
      <div className="space-y-2 pt-4 border-t">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-slate-600">Name/Event Text Alignment</Label>
          <PinButton settingKey="nameAlignment" />
        </div>
        <Select
          value={settings.nameAlignment || 'left'}
          onValueChange={(value) => updateSetting('nameAlignment', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="center">Center</SelectItem>
            <SelectItem value="right">Right</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Ticker Settings */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Scrolling Ticker</Label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Ticker Background</Label>
            <PinButton settingKey="tickerBackgroundColor" />
          </div>
          <div className="flex gap-2 items-center">
            <Input
              type="color"
              value={settings.tickerBackgroundColor || settings.borderColor}
              onChange={(e) => updateSetting('tickerBackgroundColor', e.target.value)}
              className="w-10 h-8 p-1 cursor-pointer rounded border"
            />
            <Input
              type="text"
              value={settings.tickerBackgroundColor || settings.borderColor}
              onChange={(e) => updateSetting('tickerBackgroundColor', e.target.value)}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Ticker Text Color</Label>
            <PinButton settingKey="tickerTextColor" />
          </div>
          <div className="flex gap-2 items-center">
            <Input
              type="color"
              value={settings.tickerTextColor || settings.textColor}
              onChange={(e) => updateSetting('tickerTextColor', e.target.value)}
              className="w-10 h-8 p-1 cursor-pointer rounded border"
            />
            <Input
              type="text"
              value={settings.tickerTextColor || settings.textColor}
              onChange={(e) => updateSetting('tickerTextColor', e.target.value)}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs text-slate-500">Ticker Height</Label>
              <PinButton settingKey="tickerHeight" />
            </div>
            <span className="text-xs text-slate-500">
              {settings.tickerHeight > 0 ? `${settings.tickerHeight}px` : 'Default'}
            </span>
          </div>
          <Slider
            value={[settings.tickerHeight || 0]}
            onValueChange={([value]) => updateSetting('tickerHeight', value)}
            min={0}
            max={60}
            step={1}
          />
          <p className="text-[10px] text-slate-400">
            Default reads 10px on the head to head board and 16px everywhere else.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs text-slate-500">Ticker Text Size</Label>
              <PinButton settingKey="tickerFontSize" />
            </div>
            <span className="text-xs text-slate-500">
              {settings.tickerFontSize > 0 ? `${settings.tickerFontSize}px` : 'Default'}
            </span>
          </div>
          <Slider
            value={[settings.tickerFontSize || 0]}
            onValueChange={([value]) => updateSetting('tickerFontSize', value)}
            min={0}
            max={20}
            step={1}
          />
          <p className="text-[10px] text-slate-400">
            Default reads 8px on the head to head board and 11px everywhere else.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs text-slate-500">Scroll Speed</Label>
              <PinButton settingKey="tickerSpeed" />
            </div>
            <span className="text-xs text-slate-500">{settings.tickerSpeed || 50}</span>
          </div>
          <Slider
            value={[settings.tickerSpeed || 50]}
            onValueChange={([value]) => updateSetting('tickerSpeed', value)}
            min={10}
            max={150}
            step={5}
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.tickerBold || false}
            onChange={(e) => updateSetting('tickerBold', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Ticker Bold</span>
          <PinButton settingKey="tickerBold" />
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.lockTickerToBottom || false}
            onChange={(e) => updateSetting('lockTickerToBottom', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Lock Ticker Under the Broadcast View</span>
          <PinButton settingKey="lockTickerToBottom" />
        </label>

      </div>

      {/* Presets */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Save as Preset</Label>
        <p className="text-xs text-slate-500">The look and the live stat wording are saved together.</p>
        <div className="flex gap-2">
          <Input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name"
            className="flex-1"
          />
          <Button onClick={savePreset} size="icon" disabled={!presetName.trim()}>
            <Save className="w-4 h-4" />
          </Button>
        </div>
        
        {presets.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm text-slate-600">Load Preset</Label>
            {presets.map((preset, index) => (
              <div key={index} className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="flex-1 justify-start"
                  onClick={() => loadPreset(preset)}
                >
                  {preset.name}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deletePreset(index)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stats Popup Settings */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Stats Popup Display</Label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Popup Background</Label>
            <PinButton settingKey="statPopupBackgroundColor" />
          </div>
          <div className="flex gap-2 items-center">
            <Input
              type="color"
              value={settings.statPopupBackgroundColor || '#1e293b'}
              onChange={(e) => updateSetting('statPopupBackgroundColor', e.target.value)}
              className="w-10 h-8 p-1 cursor-pointer rounded border"
            />
            <Input
              type="text"
              value={settings.statPopupBackgroundColor || '#1e293b'}
              onChange={(e) => updateSetting('statPopupBackgroundColor', e.target.value)}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Popup Text Color</Label>
            <PinButton settingKey="statPopupTextColor" />
          </div>
          <div className="flex gap-2 items-center">
            <Input
              type="color"
              value={settings.statPopupTextColor || '#ffffff'}
              onChange={(e) => updateSetting('statPopupTextColor', e.target.value)}
              className="w-10 h-8 p-1 cursor-pointer rounded border"
            />
            <Input
              type="text"
              value={settings.statPopupTextColor || '#ffffff'}
              onChange={(e) => updateSetting('statPopupTextColor', e.target.value)}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>

        <p className="text-[10px] text-slate-400">The popup text follows the Bowler Name Size.</p>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label className="text-xs text-slate-500">Time a Stat Shows For</Label>
              <PinButton settingKey="statPopupDuration" />
            </div>
            <span className="text-xs text-slate-500">{settings.statPopupDuration || 5}s</span>
          </div>
          <Slider
            value={[settings.statPopupDuration || 5]}
            onValueChange={([value]) => updateSetting('statPopupDuration', value)}
            min={1}
            max={20}
            step={1}
          />
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoStatEnabled || false}
              onChange={(e) => updateSetting('autoStatEnabled', e.target.checked)}
              className="rounded border-slate-300"
            />
            <span className="text-xs text-slate-600">Auto-Show the Best Stat</span>
          </label>
          <PinButton settingKey="autoStatEnabled" />
        </div>

        {/* The tallies are the four counts - strikes, spares, marks and open frames */}
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.totalsAutoPlay !== false}
              onChange={(e) => updateSetting('totalsAutoPlay', e.target.checked)}
              className="rounded border-slate-300"
            />
            <span className="text-xs text-slate-600">
              Auto-Show Tally Stats (strike, spare, mark and open counts) — turning this off
              means fewer auto-stats are shown
            </span>
          </label>
          <PinButton settingKey="totalsAutoPlay" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Popup Font</Label>
            <PinButton settingKey="statPopupFontFamily" />
          </div>
          <Select
            value={settings.statPopupFontFamily || settings.fontFamily}
            onValueChange={(value) => updateSetting('statPopupFontFamily', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((font) => (
                <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                  {font.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Slide Direction</Label>
            <PinButton settingKey="statPopupDirection" />
          </div>
          <Select
            value={settings.statPopupDirection || 'right'}
            onValueChange={(value) => updateSetting('statPopupDirection', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="right">Right</SelectItem>
              <SelectItem value="top">Top</SelectItem>
              <SelectItem value="bottom">Bottom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Text Alignment</Label>
            <PinButton settingKey="statPopupAlignment" />
          </div>
          <Select
            value={settings.statPopupAlignment || 'center'}
            onValueChange={(value) => updateSetting('statPopupAlignment', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.lockPopupToBottom || false}
            onChange={(e) => updateSetting('lockPopupToBottom', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Lock Popup Under the Broadcast View</span>
          <PinButton settingKey="lockPopupToBottom" />
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.statOnTicker || false}
            onChange={(e) => updateSetting('statOnTicker', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Show Stats on the Ticker</span>
          <PinButton settingKey="statOnTicker" />
        </label>

        </div>

      {/* Win Probability */}
      <WinProbabilitySettings settings={settings} updateSetting={updateSetting} />

      {/* Lane Sides */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Lane Sides</Label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showLaneSide ?? true}
            onChange={(e) => updateSetting('showLaneSide', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Show Lane Arrow Beside Each Name</span>
          <PinButton settingKey="showLaneSide" />
        </label>

        <div className="space-y-2">
          <Label className="text-xs text-slate-500">Bowler #1 Starts On</Label>
          <Select
            value={settings.laneSideStart || 'left'}
            // Picking a side here sets every pair back to it, clearing the arrows clicked on
            // the board itself
            onValueChange={(value) => onSettingsChange({ ...settings, laneSideStart: value, laneSideStarts: {} })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left Lane</SelectItem>
              <SelectItem value="right">Right Lane</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-slate-500">Bowling Style</Label>
          <Select
            value={settings.bowlingStyle || 'tournament'}
            onValueChange={(value) => updateSetting('bowlingStyle', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tournament">Tournament</SelectItem>
              <SelectItem value="regular">Regular</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-[11px] text-slate-400 leading-snug">
            Tournament alternates bowlers across the lane pair. Regular keeps a whole side of the scoreboard on the same lane.
          </p>
        </div>
      </div>

      {/* Bowler Introduction Bar */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm text-slate-600 font-medium">Bowler Introductions</Label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Text Alignment</Label>
            <PinButton settingKey="introAlignment" />
          </div>
          <Select
            value={settings.introAlignment || 'center'}
            onValueChange={(value) => updateSetting('introAlignment', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-slate-500">Animation</Label>
            <PinButton settingKey="introDirection" />
          </div>
          <Select
            value={settings.introDirection || 'wipe'}
            onValueChange={(value) => updateSetting('introDirection', value)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="wipe">Wipe</SelectItem>
              <SelectItem value="left">Slide from Left</SelectItem>
              <SelectItem value="right">Slide from Right</SelectItem>
              <SelectItem value="top">Slide from Top</SelectItem>
              <SelectItem value="bottom">Slide from Bottom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.introOnTicker || false}
            onChange={(e) => updateSetting('introOnTicker', e.target.checked)}
            className="rounded border-slate-300"
          />
          <span className="text-xs text-slate-600">Show Introductions on the Ticker</span>
          <PinButton settingKey="introOnTicker" />
        </label>
      </div>

      <AnimationSettings settings={settings} onChange={updateSetting} />
      </div>
    </PinContext.Provider>
      );
      }
