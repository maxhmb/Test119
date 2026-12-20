import React from 'react';
import CustomizationPanel from '../CustomizationPanel';

// The streamer's whole settings sheet, on the phone - colours, fonts, borders, overlays,
// bowling style, animation and everything else, exactly as the desktop desk shows it
export default function MobileDesignTab({ settings, onSettingsChange, matchFormat }) {
  return (
    <div className="m-3 rounded-xl border border-slate-200 bg-white p-3">
      <CustomizationPanel
        settings={settings}
        onSettingsChange={onSettingsChange}
        matchFormat={matchFormat}
      />
    </div>
  );
}
