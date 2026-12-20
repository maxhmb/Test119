import React from 'react';
import { Label } from "@/components/ui/label";
import PinButton from './PinButton';

// Font weight toggles for each part of the broadcast
const OPTIONS = [
  { key: 'playerNameBold', label: 'Bowler Name Bold' },
  { key: 'playerInfoBold', label: 'Bowler Info Bold' },
  { key: 'frameNumberBold', label: 'Frame Number Bold' },
  { key: 'frameScoreBold', label: 'Frame Score Bold' },
  { key: 'teamNameBold', label: 'Team Name Bold' },
  { key: 'totalBold', label: 'TOTAL Bold' },
  { key: 'hdcpBold', label: 'HDCP Bold' }
];

export default function BoldTextSettings({ settings, onChange }) {
  return (
    <div className="space-y-3 pt-4 border-t">
      <Label className="text-sm text-slate-600 font-medium">Bold Text Options</Label>
      <div className="space-y-2">
        {OPTIONS.map((option) => (
          <label key={option.key} className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings[option.key] || false}
              onChange={(e) => onChange(option.key, e.target.checked)}
              className="rounded border-slate-300"
            />
            <span className="text-sm text-slate-600">{option.label}</span>
            <PinButton settingKey={option.key} />
          </label>
        ))}
      </div>
    </div>
  );
}
