import React from 'react';
import { X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PINNABLE_SETTINGS } from './pinnedSettings';

// The settings pinned to the top bar, each one editable in a tap without opening the panel
export default function PinnedSettingsBar({ settings, onSettingsChange }) {
  const pinned = settings.pinnedSettings || [];
  if (pinned.length === 0) return null;

  // The border and the board's text share one colour, so the border takes the text with it
  const update = (key, value) => onSettingsChange({
    ...settings,
    [key]: value,
    ...(key === 'borderColor' ? { textColor: value } : {})
  });
  const unpin = (key) => onSettingsChange({
    ...settings,
    pinnedSettings: pinned.filter((entry) => entry !== key)
  });

  const numberInput = (key, def, value) => (
    <input
      type="number"
      value={value}
      min={def.min}
      max={def.max}
      step={def.step}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isNaN(next)) return;
        update(key, next);
      }}
      className="w-11 h-5 text-[11px] leading-none px-1 rounded border border-slate-300 bg-white text-slate-700"
    />
  );

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {pinned.map((key) => {
        const def = PINNABLE_SETTINGS[key];
        if (!def) return null;
        const value = settings[key];

        return (
          <div
            key={key}
            title={def.label}
            className="flex items-center gap-1 h-7 pl-1.5 pr-0.5 rounded border border-slate-200 bg-slate-50 shrink-0"
          >
            <span className="text-[9px] uppercase tracking-wide text-slate-500 whitespace-nowrap">
              {def.short || def.label}
            </span>

            {def.type === 'color' && (
              <input
                type="color"
                value={value || '#ffffff'}
                onChange={(event) => update(key, event.target.value)}
                className="w-5 h-5 p-0 border border-slate-300 rounded cursor-pointer bg-transparent"
              />
            )}

            {def.type === 'toggle' && (
              <input
                type="checkbox"
                checked={Boolean(value)}
                onChange={(event) => update(key, event.target.checked)}
                className="rounded border-slate-300 cursor-pointer"
              />
            )}

            {def.type === 'number' && numberInput(key, def, value ?? def.min ?? 0)}

            {def.type === 'select' && (
              <Select
                value={String(value ?? def.options[0].value)}
                onValueChange={(next) => update(key, next)}
              >
                <SelectTrigger className="h-5 px-1 py-0 text-[11px] w-auto min-w-[64px] gap-1 border-slate-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {def.options.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="text-xs">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <button
              type="button"
              title={`Unpin ${def.label}`}
              onClick={() => unpin(key)}
              className="text-slate-300 hover:text-slate-600 px-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
