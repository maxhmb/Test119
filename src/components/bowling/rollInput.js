// Which of a frame's boxes can take a ball. The scorecard's own inputs and the phone's keypad
// both read this, so the two allow exactly the same balls in the same order.
import { isTenPin } from './gameRules';

export function isRollDisabled(rolls = [], frameIndex = 0, rollIndex = 0) {
  const isTenthFrame = frameIndex === 9;

  if (isTenthFrame) {
    if (rollIndex === 0) return false;
    if (rollIndex === 1) return rolls[0] === undefined || rolls[0] === '';
    if (rollIndex === 2) {
      // Only get the third ball if the first two brought a strike or a spare
      const firstRoll = rolls[0];
      const secondRoll = rolls[1];
      if (secondRoll === undefined || secondRoll === '') return true;
      if (firstRoll === 'X' || firstRoll === 10) return false;
      if (secondRoll === '/' || secondRoll === 'X' || secondRoll === 10) return false;
      const sum = (parseInt(firstRoll) || 0) + (parseInt(secondRoll) || 0);
      return sum < 10;
    }
    return false;
  }

  // Regular frame - no second ball after a strike, and no third ball once the rack is down
  if (rollIndex === 0) return false;
  // Ten-pin gives a frame two balls, so its third box never takes one
  if (rollIndex === 2 && isTenPin()) return true;
  if (rolls[0] === 'X' || rolls[0] === 10) return true;
  if (rolls[rollIndex - 1] === undefined || rolls[rollIndex - 1] === '') return true;
  if (rollIndex === 2) {
    const sum = (parseInt(rolls[0]) || 0) + (parseInt(rolls[1]) || 0);
    if (rolls[1] === '/' || sum >= 10) return true;
  }
  return false;
}

// A spare always has a ball before it. When that box is still blank the ball thrown there
// knocked nothing down, so a 0 is written in rather than left empty - the spare is never read
// as ten on the balls either side of a gap.
export function withSpareZero(frame = []) {
  const next = [...frame];
  next.forEach((roll, i) => {
    if (roll !== '/' || i === 0) return;
    if (next[i - 1] === undefined || next[i - 1] === '') next[i - 1] = '0';
  });
  return next;
}

// The next box on this frame still waiting for a ball, or -1 when the frame has nothing left
export function nextEmptyRoll(rolls = [], frameIndex = 0) {
  for (let i = 0; i < 3; i++) {
    const filled = rolls[i] !== undefined && rolls[i] !== '';
    if (!filled && !isRollDisabled(rolls, frameIndex, i)) return i;
  }
  return -1;
}

// The frame a bowler is on - the first one still waiting for a ball. A bowler with nothing
// left keeps the last frame, so a score can still be corrected.
export function firstOpenFrame(frames = []) {
  for (let i = 0; i < 10; i++) {
    if (nextEmptyRoll(frames[i] || [], i) >= 0) return i;
  }
  return 9;
}

// Pins already down in the rack the next ball is bowled at. Every box holds a running count
// within its rack, so the last one filled is that count - and a strike or a spare ends the
// rack, so the ball after one starts again from nothing.
export function pinsInRack(rolls = []) {
  let pins = 0;
  for (let i = 0; i < 3; i++) {
    const roll = rolls[i];
    if (roll === undefined || roll === '') continue;
    if (roll === 'X' || roll === '/' || Number(roll) >= 10) {
      pins = 0;
      continue;
    }
    pins = parseInt(roll, 10) || 0;
  }
  return pins >= 10 ? 0 : pins;
}
