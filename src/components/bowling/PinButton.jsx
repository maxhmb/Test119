import React, { useContext } from 'react';
import { Pin } from 'lucide-react';
import { PinContext, isPinnable } from './pinnedSettings';

// The thumb tack beside a setting - pinned settings sit in the top bar for quick changes
export default function PinButton({ settingKey }) {
  const pin = useContext(PinContext);
  if (!pin || !isPinnable(settingKey)) return null;

  const pinned = (pin.pinned || []).includes(settingKey);

  return (
    <button
      type="button"
      title={pinned ? 'Unpin from the top bar' : 'Pin to the top bar'}
      aria-label={pinned ? 'Unpin from the top bar' : 'Pin to the top bar'}
      onClick={(event) => {
        // A pin sits inside the setting's own label, so the click must not toggle it
        event.preventDefault();
        event.stopPropagation();
        pin.toggle(settingKey);
      }}
      className={`shrink-0 rounded p-0.5 transition-colors ${
        pinned ? 'text-slate-800' : 'text-slate-300 hover:text-slate-500'
      }`}
    >
      <Pin className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
    </button>
  );
}
