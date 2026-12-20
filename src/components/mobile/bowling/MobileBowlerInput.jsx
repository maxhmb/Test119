import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { firstOpenFrame, nextEmptyRoll, pinsInRack } from '../rollInput';

// The keypad the scorekeeper taps. A number is the pins knocked down on that ball - the box
// itself keeps the running count the scorecard has always held, so a phone and the desktop
// store exactly the same thing.
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'X', '0', '/'];

const shown = (value) => {
  if (value === undefined || value === '') return '';
  if (value === 0 || value === '0') return '-';
  return String(value);
};

// One bowler's ball entry: the frame they are on, its three boxes and the keypad. Any box can
// be tapped, and the arrows beside the name walk to the bowler either side of this one, so a
// wrong score is always in reach.
export default function MobileBowlerInput({ gameIndex, player, label, laneSide = 'left', compact = false, onFrameChange, onStepBowler, onFlipLane }) {
  const frames = player?.frames || [];
  const [picked, setPicked] = useState({ frame: null, box: null });

  const frameIndex = picked.frame === null ? firstOpenFrame(frames) : Math.min(picked.frame, 9);
  const rolls = frames[frameIndex] || [];
  const openBox = nextEmptyRoll(rolls, frameIndex);
  const box = picked.box === null ? Math.max(0, openBox) : Math.min(picked.box, 2);

  const base = pinsInRack(rolls.slice(0, box));

  const stepFrame = (delta) => {
    setPicked({ frame: Math.max(0, Math.min(9, frameIndex + delta)), box: null });
  };

  const writeBox = (value) => {
    const next = [...rolls];
    while (next.length < 3) next.push('');
    next[box] = value;
    // Anything after the ball just changed is re-entered from here
    for (let i = box + 1; i < 3; i++) next[i] = '';

    onFrameChange(gameIndex, 0, frameIndex, next);

    // Jumping ahead stays put - only a ball written in the natural order moves the cursor on
    if (box !== openBox) {
      setPicked({ frame: frameIndex, box });
      return;
    }

    const stillOpen = nextEmptyRoll(next, frameIndex);
    if (stillOpen >= 0) setPicked({ frame: frameIndex, box: stillOpen });
    else if (frameIndex < 9) setPicked({ frame: frameIndex + 1, box: null });
    else setPicked({ frame: frameIndex, box: 2 });
  };

  const enterPins = (pins) => writeBox(base + pins);

  const keyDisabled = (key) => {
    if (key === 'X') return base !== 0;
    if (key === '/') return base >= 10;
    return base + Number(key) > 10;
  };

  const pressKey = (key) => {
    if (keyDisabled(key)) return;
    if (key === 'X') writeBox('X');
    else if (key === '/') writeBox('/');
    else enterPins(Number(key));
  };

  const keySize = compact ? 'h-9 text-base' : 'h-12 text-lg';
  const boxSize = compact ? 'h-10 text-base' : 'h-12 text-lg';

  return (
    <div className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-2' : 'p-3'}`}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onStepBowler?.(-1)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 active:bg-slate-200"
          aria-label="Previous bowler"
        >
          <ChevronLeft size={14} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          {label ? (
            <p className="text-[9px] uppercase tracking-wide text-slate-400 truncate">{label}</p>
          ) : null}
          <div className="flex min-w-0 items-center justify-center gap-1">
            {/* The lane this bowler is on, beside the name - tapping it switches the side
                they step up on */}
            <button
              type="button"
              onClick={() => onFlipLane?.()}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 active:bg-slate-200"
              aria-label={`Up on the ${laneSide} lane - tap to switch`}
              title="Tap to switch this bowler's lane"
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  width: 0,
                  height: 0,
                  borderTop: '5px solid transparent',
                  borderBottom: '5px solid transparent',
                  ...(laneSide === 'left'
                    ? { borderRight: '8px solid currentColor' }
                    : { borderLeft: '8px solid currentColor' })
                }}
              />
            </button>
            <p className={`min-w-0 ${compact ? 'text-sm' : 'text-lg'} font-bold text-slate-900 truncate`}>
              {player?.name || `Bowler ${gameIndex + 1}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStepBowler?.(1)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 active:bg-slate-200"
          aria-label="Next bowler"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-1.5 flex items-center justify-between rounded-md bg-slate-100 px-1 py-1">
        <button
          type="button"
          onClick={() => stepFrame(-1)}
          disabled={frameIndex === 0}
          className="flex h-6 w-6 items-center justify-center rounded text-slate-600 disabled:opacity-30"
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-[11px] font-semibold text-slate-700">
          {compact ? `F${frameIndex + 1}` : `Frame ${frameIndex + 1}`}
        </span>
        <button
          type="button"
          onClick={() => stepFrame(1)}
          disabled={frameIndex === 9}
          className="flex h-6 w-6 items-center justify-center rounded text-slate-600 disabled:opacity-30"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-1.5 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setPicked({ frame: frameIndex, box: i })}
            className={`flex-1 ${boxSize} rounded-lg border font-bold tabular-nums transition-colors ${
              i === box ? 'border-slate-800 bg-slate-100 text-slate-900' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            {shown(rolls[i])}
          </button>
        ))}
      </div>

      <p className="mt-1 text-[10px] text-slate-500">
        Ball {box + 1} · {base} {base === 1 ? 'pin' : 'pins'} down
      </p>

      <div className="mt-1.5 grid grid-cols-4 gap-1">
        {KEYPAD.map((key) => {
          const disabled = keyDisabled(key);
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => pressKey(key)}
              className={`${keySize} rounded-lg border font-bold transition-colors ${
                disabled
                  ? 'border-slate-100 bg-slate-50 text-slate-300'
                  : 'border-slate-200 bg-slate-50 text-slate-800 active:bg-slate-200'
              }`}
            >
              {key}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => writeBox('')}
        disabled={rolls[box] === undefined || rolls[box] === ''}
        className={`mt-1.5 w-full ${compact ? 'h-8 text-[11px]' : 'h-10 text-xs'} rounded-lg border border-slate-200 bg-white font-semibold text-slate-600 disabled:opacity-40`}
      >
        Clear this ball
      </button>
    </div>
  );
}
