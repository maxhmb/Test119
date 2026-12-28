// Bowling scoring calculator - duckpin and ten-pin
// Duckpin rules: 3 balls per frame, 10 frames. Ten-pin rules: 2 balls per frame, the same
// strike and spare bonuses, and an open frame settled on its second ball.
// Strike (X) = 10 pins on first ball, bonus = next 2 balls
// Spare = 10 pins on first TWO balls only, bonus = next 1 ball
// If you knock down all 10 on 3rd ball (duckpin), it's just 10 points, NO bonus
import { isTenPin, frameBoxCount } from './gameRules';

export function parseRoll(roll, previousRolls = []) {
  if (roll === '' || roll === undefined) return null;
  if (roll === 'X') return 10;
  if (roll === '/') {
    // Spare means total of 10 minus previous rolls in frame
    const prevSum = previousRolls.reduce((sum, r) => {
      const val = parseRoll(r);
      return sum + (val || 0);
    }, 0);
    return 10 - prevSum;
  }
  const num = parseInt(roll);
  return isNaN(num) ? null : num;
}

// Balls bowled in a frame, read from its boxes. The boxes hold a running pin count, so
// "1, 3" is 1 pin then 2 more. A box reading lower than the pins bowled so far is a
// single ball count instead ("3, 2" = 3 pins then 2 more). X and / always stand alone.
export function getFrameBalls(frame = []) {
  const balls = [];
  let pinsSoFar = 0;
  const filled = (index) => frame[index] !== undefined && frame[index] !== '';
  // A strike followed by the two bonus balls written as plain counts (X, 1, 9) is a spare
  // across those balls - read as counts, not as a running total
  const bonusPairCounts = (frame[0] === 'X' || frame[0] === 10)
    && frame[1] !== undefined && frame[1] !== '' && frame[1] !== '/'
    && frame[2] !== undefined && frame[2] !== '' && frame[2] !== '/'
    && Number(frame[1]) + Number(frame[2]) === 10;
  if (bonusPairCounts) return [10, Number(frame[1]), Number(frame[2])];

  for (let i = 0; i < 3; i++) {
    const roll = frame[i];
    if (roll === undefined || roll === '') {
      // A blank box is a ball that knocked nothing down whenever a box after it holds a
      // value - nobody types a 0, but the ball was still thrown. Reading a blank as no ball
      // at all is what turned a 0-then-spare into a single 10, and a three-ball frame into
      // two balls.
      if (filled(i + 1) || filled(i + 2)) balls.push(0);
      continue;
    }

    if (roll === 'X') {
      balls.push(10);
      pinsSoFar = 0;
      continue;
    }

    if (roll === '/') {
      balls.push(Math.max(0, 10 - pinsSoFar));
      pinsSoFar = 0;
      continue;
    }

    const value = parseRoll(roll);
    if (value === null) continue;

    const ball = value >= pinsSoFar ? value - pinsSoFar : value;
    balls.push(ball);
    pinsSoFar += ball;
  }

  return balls;
}

export function calculateFrameScores(frames) {
  const scores = [];
  let runningTotal = 0;

  for (let frameIndex = 0; frameIndex < 10; frameIndex++) {
    const frame = frames[frameIndex] || [];
    const isTenthFrame = frameIndex === 9;

    // Get roll values for this frame
    const roll1 = parseRoll(frame[0]);
    const roll2 = parseRoll(frame[1], [frame[0]]);
    const roll3 = parseRoll(frame[2], [frame[0], frame[1]]);

    // Check what's in each box
    const box1Empty = frame[0] === undefined || frame[0] === '';
    const box2Empty = frame[1] === undefined || frame[1] === '';
    const box3Empty = frame[2] === undefined || frame[2] === '';
    
    // Check if user entered spare in box 2 (skipping box 1)
    const hasSpareInBox2 = box1Empty && frame[1] === '/';
    
    // Check if user entered total in box 2 only (for strike bonus - combined first two balls)
    const hasTotalInBox2Only = box1Empty && roll2 !== null && !box3Empty && roll3 !== null;
    
    // Check if user entered a total directly in box 3 (skipping box 1 and 2)
    const hasDirectTotalInBox3 = box1Empty && box2Empty && roll3 !== null;
    
    // Check for box 1 and box 3 only (spare bonus scenario - first ball + third ball total)
    const hasBox1AndBox3Only = roll1 !== null && box2Empty && roll3 !== null;

    if (isTenthFrame) {
      const tenthBalls = getFrameBalls(frame);

      if (tenthBalls.length === 0) {
        scores.push(null);
        continue;
      }

      const isStrike = roll1 === 10 || frame[0] === 'X';
      const isSpare = !isStrike && tenthBalls.length >= 2 && tenthBalls[0] + tenthBalls[1] === 10;

      if (isStrike) {
        // Strike - the two remaining balls of this frame are the bonus
        if (tenthBalls.length >= 3) {
          runningTotal += 10 + tenthBalls[1] + tenthBalls[2];
          scores.push(runningTotal);
          continue;
        }
        if (frame[1] === '/' || frame[2] === '/') {
          // The two bonus balls together made a spare
          runningTotal += 20;
          scores.push(runningTotal);
          continue;
        }
        if (box2Empty && roll3 !== null) {
          // Box 3 holds the combined total of the two bonus balls
          runningTotal += 10 + roll3;
          scores.push(runningTotal);
          continue;
        }
        if (!box2Empty && box3Empty && Number(frame[1]) === 10) {
          // Box 2 holds the combined total of the two bonus balls
          runningTotal += 20;
          scores.push(runningTotal);
          continue;
        }
        scores.push(null);
        continue;
      }

      // Middle box skipped - the last box holds the frame's running total
      if (box2Empty && !box3Empty && roll1 !== null) {
        runningTotal += roll3;
        scores.push(runningTotal);
        continue;
      }

      if (isSpare) {
        // Spare on the first two balls - one bonus ball follows, and in this frame that is
        // always the third ball (a blank first box is still a ball)
        const bonus = tenthBalls[2];
        if (bonus === undefined) {
          scores.push(null);
          continue;
        }
        runningTotal += 10 + bonus;
        scores.push(runningTotal);
        continue;
      }

      // Open frame - the last filled box is the frame's running total. A ten-pin tenth with no
      // mark in it is open once two balls are in, with no third ball to wait for - a strike or
      // a spare there still has its bonus balls to come
      const openTenthDone = isTenPin() && tenthBalls.length >= 2 && !isStrike && !isSpare;
      if (box3Empty && !openTenthDone) {
        scores.push(null);
        continue;
      }
      runningTotal += tenthBalls.reduce((sum, ball) => sum + ball, 0);
      scores.push(runningTotal);
      continue;
    }

    // Shorthand patterns for frames 1-9 only
    if (hasDirectTotalInBox3) {
      // User entered total pins directly in box 3
      runningTotal += roll3;
      scores.push(runningTotal);
      continue;
    }

    if (hasTotalInBox2Only) {
      // User put combined total of first two balls in box 2, frame total in box 3
      // This is for after a strike - box 2 = first two balls combined for strike bonus
      runningTotal += roll3;
      scores.push(runningTotal);
      continue;
    }

    if (hasBox1AndBox3Only) {
      // Box 1 = first ball, Box 3 = frame total (used after spare bonus)
      runningTotal += roll3;
      scores.push(runningTotal);
      continue;
    }

    // Check for open frame with 0s (gutter balls)
    const hasZeroInBox1 = frame[0] === 0 || frame[0] === '0';
    const hasZeroInBox3 = frame[2] === 0 || frame[2] === '0';
    if (hasZeroInBox1 && box2Empty && hasZeroInBox3) {
      // 0 in first and third box, empty second = all gutter balls = 0 points
      runningTotal += 0;
      scores.push(runningTotal);
      continue;
    }

    if (hasSpareInBox2) {
      // Spare entered in box 2 means 10 pins on first two balls, need bonus
      const nextRolls = getNextRolls(frames, frameIndex, 1);
      if (nextRolls.length < 1 || nextRolls[0] === null) {
        scores.push(null);
        continue;
      }
      runningTotal += 10 + nextRolls[0];
      scores.push(runningTotal);
      continue;
    }

    if (roll1 === null) {
      scores.push(null);
      continue;
    }

    // Regular frame (1-9)
    const isStrike = roll1 === 10 || frame[0] === 'X';
    const frameBalls = getFrameBalls(frame);
    // Spare ONLY counts if you get 10 on first TWO balls (not three)
    const isSpareOnTwo = !isStrike && frameBalls.length >= 2 && frameBalls[0] + frameBalls[1] === 10;

    if (isStrike) {
      // Strike: need next 2 rolls for bonus
      const nextRolls = getNextRolls(frames, frameIndex, 2);
      if (nextRolls.length < 2 || nextRolls.some(r => r === null)) {
        scores.push(null);
        continue;
      }
      runningTotal += 10 + nextRolls[0] + nextRolls[1];
      scores.push(runningTotal);
    } else if (isSpareOnTwo) {
      // Spare on first two balls: need next 1 roll for bonus
      const nextRolls = getNextRolls(frames, frameIndex, 1);
      if (nextRolls.length < 1 || nextRolls[0] === null) {
        scores.push(null);
        continue;
      }
      runningTotal += 10 + nextRolls[0];
      scores.push(runningTotal);
    } else {
      // Open frame - the boxes are a running pin count. A box nobody typed into only reads as
      // a 0 when it sits left of the last box that was filled, so a frame whose last ball is
      // still to come keeps its total off the board until that ball lands
      if (frameBalls.length < frameBoxCount(frameIndex)) {
        scores.push(null);
        continue;
      }
      const totalPins = frameBalls.reduce((sum, ball) => sum + ball, 0);
      runningTotal += totalPins;
      scores.push(runningTotal);
    }
  }

  return scores;
}

// The balls bowled after a frame, in the order they were thrown. Every frame is read the
// same way the sheet is, so a bonus ball is always the ball that was actually thrown - a
// blank box is a 0, never a missing ball.
function getNextRolls(frames, currentFrameIndex, count) {
  const rolls = [];

  for (let fi = currentFrameIndex + 1; fi < 10 && rolls.length < count; fi++) {
    getFrameBalls(frames[fi] || []).forEach((ball) => {
      if (rolls.length < count) rolls.push(ball);
    });
  }

  return rolls;
}

export function getTotalScore(frameScores) {
  // Get the last non-null score
  for (let i = frameScores.length - 1; i >= 0; i--) {
    if (frameScores[i] !== null) {
      return frameScores[i];
    }
  }
  return 0;
}

// Where the bowler stands after each frame: completed frames, plus any marks still waiting
// on bonus balls. A mark counts as 10, plus whatever bonus balls have been bowled since.
// This is the reading the scoreboard shows, so a lead is never read off a provisional total.
export function getRunningTotals(frames = []) {
  const scores = calculateFrameScores(frames);
  const totals = [];
  let total = 0;

  for (let i = 0; i < Math.min(frames.length, 10); i++) {
    const score = scores[i];
    if (score !== null && score !== undefined) {
      total = score;
      totals.push(total);
      continue;
    }

    const frame = frames[i] || [];
    if (frame.every((roll) => roll === undefined || roll === '')) {
      totals.push(total);
      continue;
    }

    const balls = getFrameBalls(frame);
    if (balls.length === 0) {
      totals.push(total);
      continue;
    }

    // The last frame banks every ball thrown in it - its bonus balls sit inside the frame,
    // never in the frames after it, so nothing is looked for beyond the tenth
    if (i === 9) {
      total += balls.reduce((sum, ball) => sum + ball, 0);
      totals.push(total);
      continue;
    }

    if (parseRoll(frame[0]) === 10) {
      // Strike - count it as 10 plus the bonus balls bowled so far
      const next = getNextRolls(frames, i, 2);
      total += 10 + next.reduce((sum, ball) => sum + ball, 0);
      totals.push(total);
      continue;
    }

    if (balls.length >= 2 && balls[0] + balls[1] === 10) {
      const next = getNextRolls(frames, i, 1);
      total += 10 + next.reduce((sum, ball) => sum + ball, 0);
      totals.push(total);
      continue;
    }

    // Pins already knocked down in a frame still being bowled are banked - a 9 count is
    // worth 9 however the last ball of the frame falls
    total += balls.reduce((sum, ball) => sum + ball, 0);
    totals.push(total);
  }

  return totals;
}

// Where the bowler stands right now
export function getDisplayTotal(frames = []) {
  const totals = getRunningTotals(frames);
  return totals.length ? totals[totals.length - 1] : 0;
}

// The scoreboard's TOTAL box reads only settled frames - a frame still being bowled, or a
// mark still waiting on its bonus balls, leaves the box where it was, so the number steps
// frame by frame instead of creeping up ball by ball. Stats keep reading getDisplayTotal,
// which knows the ball by ball total a lead is read from.
export function getPostedTotal(frames = []) {
  return getTotalScore(calculateFrameScores(frames));
}

// A mark still waiting on its bonus balls puts its ten on the board straight away, so a fresh
// strike reads "10+" instead of "0+" - and the bonus balls already bowled count with it, so a
// double is worth 30, not 20: the second strike is also the first one's first bonus ball.
// Open frames still only count once they settle
export function getPendingMarkPins(frames = []) {
  const scores = calculateFrameScores(frames);
  return frames.reduce((sum, frame, index) => {
    if (!frame || scores[index] !== null) return sum;
    const balls = getFrameBalls(frame);
    const isStrike = balls.length >= 1 && balls[0] === 10;
    const isSpare = balls.length >= 2 && balls[0] + balls[1] === 10;
    if (!isStrike && !isSpare) return sum;
    const bonus = getNextRolls(frames, index, isStrike ? 2 : 1)
      .reduce((total, ball) => total + (ball || 0), 0);
    return sum + 10 + bonus;
  }, 0);
}

// How many marks are still waiting on their bonus balls - a double has two of them, so the
// board can say so ("++") instead of counting every wait as a single "+"
export function getPendingMarkCount(frames = []) {
  const scores = calculateFrameScores(frames);
  return frames.reduce((count, frame, index) => {
    if (!frame || scores[index] !== null) return count;
    const balls = getFrameBalls(frame);
    const isStrike = balls.length >= 1 && balls[0] === 10;
    const isSpare = balls.length >= 2 && balls[0] + balls[1] === 10;
    return isStrike || isSpare ? count + 1 : count;
  }, 0);
}

// True while the bowler's latest frame still has balls to come
export function hasIncompleteEntry(frames = [], frameScores = []) {
  for (let i = Math.min(frames.length, 10) - 1; i >= 0; i--) {
    const frame = frames[i] || [];
    if (frame.every((roll) => roll === undefined || roll === '')) continue;
    return frameScores[i] === null || frameScores[i] === undefined;
  }
  return false;
}
