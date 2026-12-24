import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { firstOpenFrame, nextEmptyRoll, pinsInRack } from '../rollInput';
import { frameBoxCount, isTenPin } from '../gameRules';

// The keypad the scorekeeper taps. A number is the pins knocked down on that ball - the box
// itself keeps the running count the scorecard has always held, so a phone and the desktop
// store exactly the same thing. A strike and a spare are marks, so they have a box of their own.
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '0', 'X'];
// Ten-pin has no use for the 10 key - all ten on a ball is a strike or a spare, and those have
// keys of their own
const TEN_PIN_KEYS = KEYS.filter((key) => key !== '10');

const shown = (value) => {
  if (value === undefined || value === '') return '';
  if (value === 0 || value === '0') return '-';
  return String(value);
};

// One bowler's ball entry: the frame they are on, its three boxes and the keypad. The frame is
// read off the sheet itself, so the card always sits on the ball that needs filling in - a tap on
// another frame is a correction, and it lets go as soon as a ball lands or the turn comes round.
export default function MobileBowlerInput({ gameIndex, player, label, laneSide = 'left', compact = false, turnKey, onFrameChange, onStepBowler, onFlipLane }) {
  const frames = player?.frames || [];
  const [correction, setCorrection] = useState(null);

  const framesKey = frames.map((frame) => (frame || []).join('|')).join('/');
  useEffect(() => {
    setCorrection(null);
  }, [framesKey, turnKey]);

  const autoFrame = firstOpenFrame(frames);
  const frameIndex = correction ? Math.min(correction.frame, 9) : autoFrame;
  const rolls = frames[frameIndex] || [];
  // Ten-pin draws two boxes a frame, duckpin three - the tenth keeps its three either way
  const boxCount = frameBoxCount(frameIndex);
  const openBox = nextEmptyRoll(rolls, frameIndex);
  const box = correction && correction.box !== null && correction.frame === frameIndex
    ? Math.min(correction.box, 2)
    : Math.max(0, openBox);

  const base = pinsInRack(rolls.slice(0, box));

  const pick = (frame, boxIndex) => setCorrection({ frame, box: boxIndex });
  const stepFrame = (delta) => pick(Math.max(0, Math.min(9, frameIndex + delta)), null);

  const lastFilled = () => {
    for (let i = 2; i >= 0; i--) {
      if (rolls[i] !== undefined && rolls[i] !== '') return i;
    }
    return -1;
  };

  // Outside the tenth a strike is the frame's first ball and a spare its second, whatever box the
  // cursor happens to be on. The tenth frame follows its own balls in order.
  const strikeBox = () => (frameIndex === 9 ? box : 0);
  // An untouched box is a ball that knocked nothing down, so a spare needs no zero typed in
  // before it - the first ball of an empty frame is already a zero
  const spareBox = () => {
    const last = lastFilled();
    if (last > 1) return -1;
    if (last < 0) return 1;
    const value = rolls[last];
    if (value === 'X' || value === '/' || Number(value) >= 10) return -1;
    return last + 1;
  };

  const writeBox = (value, atBox) => {
    const next = [...rolls];
    while (next.length < 3) next.push('');
    // Every box before this one has already been bowled - an untouched one is a zero, so a
    // spare can go straight into the second ball without a count being typed first
    for (let i = 0; i < atBox; i++) if (next[i] === undefined || next[i] === '') next[i] = 0;
    next[atBox] = value;
    // Anything after the ball just changed is re-entered from here
    for (let i = atBox + 1; i < 3; i++) next[i] = '';
    onFrameChange(gameIndex, 0, frameIndex, next);
  };

  const keyDisabled = (key) => {
    if (key === 'X') return pinsInRack(rolls.slice(0, strikeBox())) !== 0;
    // A 10 is all ten pins down on the ball being entered - the first ball of a frame it is a
    // strike, the second it is a spare, and it stays in the box the cursor is on
    if (key === '10') return openBox < 0;
    if (key === '/') return spareBox() < 0;
    return base + Number(key) > 10;
  };

  const pressKey = (key) => {
    if (keyDisabled(key)) return;
    if (key === 'X') writeBox('X', strikeBox());
    else if (key === '10') writeBox(10, box);
    else if (key === '/') writeBox('/', spareBox());
    else writeBox(base + Number(key), box);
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
        {Array.from({ length: boxCount }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => pick(frameIndex, i)}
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
        {(isTenPin() ? TEN_PIN_KEYS : KEYS).map((key) => {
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
        disabled={keyDisabled('/')}
        onClick={() => pressKey('/')}
        className={`mt-1 w-full ${keySize} rounded-lg border font-bold transition-colors ${
          keyDisabled('/')
            ? 'border-slate-100 bg-slate-50 text-slate-300'
            : 'border-slate-200 bg-slate-50 text-slate-800 active:bg-slate-200'
        }`}
      >
        /
      </button>

      <button
        type="button"
        onClick={() => writeBox('', box)}
        disabled={rolls[box] === undefined || rolls[box] === ''}
        className={`mt-1.5 w-full ${compact ? 'h-8 text-[11px]' : 'h-10 text-xs'} rounded-lg border border-slate-200 bg-white font-semibold text-slate-600 disabled:opacity-40`}
      >
        Clear this ball
      </button>
    </div>
  );
}
