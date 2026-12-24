// What a bowler still has to bring to reach a target. Every way the last frame can still be
// bowled is scored, so the answer is the true minimum - the least pins that reach the
// target, and the shots that bring them.
import { getDisplayTotal, getFrameBalls } from './ScoreCalculator';
import { isTenPin } from './gameRules';

const pinsIn = (balls = []) => balls.reduce((sum, ball) => sum + ball, 0);

// Marks in a set of balls: a strike stands alone, a spare takes the first two
function marksIn(balls = []) {
  const [first, second] = balls;
  if (first === 10) return 1 + (second === 10 ? 1 : 0);
  return first + second === 10 ? 1 : 0;
}

// The balls of every frame on the sheet
function sheetBalls(frames = []) {
  const out = [];
  for (let i = 0; i < 10; i++) out.push(getFrameBalls(frames[i] || []));
  return out;
}

// The next balls after a frame, for its bonus
function ballsAfter(balls, index, count) {
  const out = [];
  for (let i = index + 1; i < 10 && out.length < count; i++) {
    balls[i].forEach((ball) => {
      if (out.length < count) out.push(ball);
    });
  }
  return out;
}

// The running total of a sheet, scored off the ball values themselves - a strike's two
// bonus balls cannot be told apart from a running count once they are written in boxes, so
// the last frame is read from the values being tried rather than from the sheet.
export function sheetTotal(frames = [], tenthBalls = null) {
  const balls = sheetBalls(frames);
  if (tenthBalls) balls[9] = tenthBalls;

  let total = 0;

  for (let i = 0; i < 10; i++) {
    const thrown = balls[i];
    if (thrown.length === 0) return null;
    const [a, b = 0, c = 0] = thrown;

    // The last frame carries its own bonus balls, so it is read straight off the values
    if (i === 9) {
      if (a === 10 || a + b === 10) {
        // A marked tenth is only settled once its bonus balls are in
        if (thrown.length < 3) return null;
        total += a === 10 ? 10 + b + c : 10 + c;
        continue;
      }
      // An open tenth is two balls in ten-pin, three in duckpin
      if (thrown.length < (isTenPin() ? 2 : 3)) return null;
      total += a + b + c;
      continue;
    }

    if (a === 10) {
      const next = ballsAfter(balls, i, 2);
      if (next.length < 2) return null;
      total += 10 + next[0] + next[1];
      continue;
    }

    if (thrown.length >= 2 && a + b === 10) {
      const next = ballsAfter(balls, i, 1);
      if (next.length < 1) return null;
      total += 10 + next[0];
      continue;
    }

    // An open frame is bowled out off the one rack - three balls in duckpin, two in ten-pin
    if (thrown.length < (isTenPin() ? 2 : 3)) return null;
    total += a + b + c;
  }

  return total;
}

// The total the bowler finishes on with these balls added to the last frame
export function tenthTotal(player, extra = []) {
  const frames = (player.frames || []).slice(0, 10);
  return sheetTotal(frames, [...getFrameBalls(frames[9] || []), ...extra]);
}

// Every way the last frame can still be bowled from here - a strike leaves two bonus balls
// on a fresh rack, a spare leaves one, and an open frame is three balls off the one rack
export function continuations(thrown = []) {
  const out = [];
  const [first, second] = thrown;

  if (thrown.length === 0) {
    for (let b1 = 0; b1 <= 10; b1++) {
      if (b1 === 10) {
        // A strike puts up a fresh rack for the two bonus balls, and a count on the first of
        // them leaves only the pins still standing for the second
        for (let b2 = 0; b2 <= 10; b2++) {
          const rack = b2 === 10 ? 10 : 10 - b2;
          for (let b3 = 0; b3 <= rack; b3++) out.push([b1, b2, b3]);
        }
        continue;
      }
      for (let b2 = 0; b2 <= 10 - b1; b2++) {
        if (b1 + b2 === 10) {
          for (let b3 = 0; b3 <= 10; b3++) out.push([b1, b2, b3]);
        } else if (isTenPin()) {
          // A ten-pin frame is over on its second ball when it is not marked
          out.push([b1, b2]);
        } else {
          for (let b3 = 0; b3 <= 10 - b1 - b2; b3++) out.push([b1, b2, b3]);
        }
      }
    }
    return out;
  }

  if (thrown.length === 1) {
    if (first === 10) {
      // The same fresh rack, so a count on the next ball leaves only what is still standing
      for (let b2 = 0; b2 <= 10; b2++) {
        const rack = b2 === 10 ? 10 : 10 - b2;
        for (let b3 = 0; b3 <= rack; b3++) out.push([b2, b3]);
      }
      return out;
    }
    for (let b2 = 0; b2 <= 10 - first; b2++) {
      if (first + b2 === 10) {
        for (let b3 = 0; b3 <= 10; b3++) out.push([b2, b3]);
      } else if (isTenPin()) {
        // An open ten-pin frame has no ball after its second
        out.push([b2]);
      } else {
        for (let b3 = 0; b3 <= 10 - first - b2; b3++) out.push([b2, b3]);
      }
    }
    return out;
  }

  if (thrown.length === 2) {
    // A spare puts up a fresh rack for the last ball; a strike followed by a count leaves
    // only the pins still standing on it
    if (first === 10) {
      const rack = second === 10 ? 10 : 10 - second;
      for (let b3 = 0; b3 <= rack; b3++) out.push([b3]);
      return out;
    }
    if (first + second === 10) {
      for (let b3 = 0; b3 <= 10; b3++) out.push([b3]);
      return out;
    }
    // A ten-pin frame has no ball after its second unless one of them was a mark
    if (isTenPin()) return [[]];
    for (let b3 = 0; b3 <= 10 - first - second; b3++) out.push([b3]);
    return out;
  }

  return [[]];
}

// The least pins still to knock down, the shots that bring them, and the least that has to
// land on the very next ball. kind: 'safe' once nothing more is needed, 'impossible' when
// the target can no longer be reached at all.
export function lastFrameNeed(player, target, handicap = 0) {
  const thrown = getFrameBalls((player.frames || [])[9] || []);
  let best = null;
  let easiest = null;
  let minNext = null;
  // The least pins a winning route needs when the first ball is not a strike - the weakest
  // way a frame can be marked, which is what "a mark and N" has to hold true for
  let spareBest = null;
  // Every first ball that still brings the target, and whether an open frame ever does. With
  // all eleven of them winning and no open frame reaching it there is no minimum worth
  // naming - the frame can be won off any count and a mark, so it is said as the mark it takes
  const winningFirsts = new Set();
  let openFrameWins = false;
  // A marked route that needs nothing behind the mark - the mark on its own brings the target
  let markOnlyWins = false;
  // A winning route off a rack that is not marked, read with the balls already thrown in it
  let openRackWins = false;

  // Whether the next ball starts on a fresh rack - a strike or a spare puts one up
  const freshRack = thrown.length === 0
    || (thrown.length === 1 && thrown[0] === 10)
    || (thrown.length === 2 && (thrown[0] === 10 || thrown[0] + thrown[1] === 10));

  continuations(thrown).forEach((shots) => {
    const total = tenthTotal(player, shots);
    if (total === null || total + handicap < target) return;

    const next = shots.length > 0 ? shots[0] : 0;
    if (minNext === null || next < minNext) minNext = next;

    const pins = pinsIn(shots);
    const marks = marksIn(shots);

    // A strike carries two bonus balls and a spare only one, so the same pins reach further
    // off a strike. The spare route is the one a "mark" has to be able to keep
    if (next !== 10 && (spareBest === null || pins < spareBest)) spareBest = pins;

    winningFirsts.add(next);
    if (marks === 0) openFrameWins = true;

    // Whether this route marks the frame, read with the balls already thrown in it - a spare is
    // the frame's first two balls together, so a count that completes one is a mark even though
    // the shots on their own do not add to ten
    const frameBalls = [...thrown, ...shots];
    const marksFrame = frameBalls[0] === 10
      || (frameBalls.length >= 2 && frameBalls[0] + frameBalls[1] === 10);

    if (!marksFrame) openRackWins = true;
    // A mark that settles it with nothing on the ball behind it
    if (marksFrame && shots[0] !== 10 && (shots[1] ?? 0) === 0) markOnlyWins = true;
    // The number said is the true minimum: the cheapest way wins
    if (!best || pins < best.pins || (pins === best.pins && next < best.next)) {
      best = { pins, marks, next, shots };
    }

    // The way it is worded asks the least of the very next ball, so a count and a mark is
    // never passed over for a strike that happens to use fewer pins overall. On a tie the
    // path with more marks is the one said, so 24 pins reads as "a double and 4" rather
    // than "a strike and 14"
    if (
      !easiest
      || next < easiest.next
      || (next === easiest.next && pins < easiest.pins)
      || (next === easiest.next && pins === easiest.pins && marks > easiest.marks)
    ) {
      easiest = { pins, marks, next, shots };
    }
  });

  if (!best) {
    return {
      kind: 'impossible', pins: null, shots: [], minNext: null, marks: 0, markWins: false, thrown, freshRack
    };
  }
  if (best.pins === 0) {
    return {
      kind: 'safe', pins: 0, shots: [], minNext: 0, marks: 0, markWins: false, thrown, freshRack
    };
  }

  // The shots said are the ones that bring the fewest pins - a path that asks for a smaller
  // first ball but more pins in all is never named, so the shots and the pins always agree
  const said = easiest.pins === best.pins ? easiest : best;

  return {
    kind: 'need',
    pins: best.pins,
    shots: said.shots,
    next: easiest.next,
    marks: said.marks,
    minNext,
    // The least pins a marked frame brings without a strike to help it
    sparePins: spareBest,
    // Any first ball wins and no open frame does - the frame takes a mark, whatever else falls
    markWins: !openFrameWins && winningFirsts.size >= 11,
    // Whether the rack in front of the bowler can bring the target on its own
    openWins: openFrameWins,
    // Whether the pins still standing bring it without the frame being marked
    openRackWins,
    // Whether a mark on this rack settles it without a pin behind it
    markOnlyWins,
    thrown,
    freshRack
  };
}

// The shots said the way a bowler would say them: "a spare and 9", "a double and 5",
// "11 pins"
export function needPhrase(shots = []) {
  const [first = 0, second = 0, third = 0] = shots;
  const total = pinsIn(shots);
  const pins = (count) => `${count} pin${count === 1 ? '' : 's'}`;

  if (first === 10) {
    if (second === 10) {
      if (third === 10) return 'a triple';
      return third === 0 ? 'a double' : `a double and ${third}`;
    }
    const rest = second + third;
    if (rest === 10) return 'a strike, then a spare';
    return rest === 0 ? 'a strike' : `a strike and ${rest}`;
  }

  if (first + second === 10) return third === 0 ? 'a spare' : `a spare and ${third}`;

  return pins(total);
}

// A mark in the ninth is only half told: its bonus balls are the tenth's first one or two, and
// until they are bowled the total is still open
function ninthBonusPending(frames = []) {
  const ninth = getFrameBalls(frames[8] || []);
  if (ninth.length === 0) return false;

  const tenth = getFrameBalls(frames[9] || []);
  // A strike in the ninth is owed the tenth's first two balls, a spare only its first
  if (ninth[0] === 10) return tenth.length < 2;
  if (ninth.length >= 2 && ninth[0] + ninth[1] === 10) return tenth.length < 1;
  return false;
}

// A frame's pins are known once it has been bowled out - a strike or a spare is known the
// moment it is made, an open frame on its last ball
function frameKnown(frame = []) {
  const balls = getFrameBalls(frame);
  if (balls.length === 0) return false;
  if (balls[0] === 10) return true;
  if (balls.length >= 2 && balls[0] + balls[1] === 10) return true;
  return balls.length >= (isTenPin() ? 2 : 3);
}

// How many pins a side still needs. With only the last frame left the exact minimum is
// searched for; before that every pin knocked down adds straight on, so the shortfall is
// the least that can bring the target.
export function pinsStillNeeded(player, target, handicap = 0) {
  const frames = (player.frames || []).slice(0, 10);
  const lastFrameLeft = frames.length >= 9 && frames.slice(0, 9).every(frameKnown);

  if (!lastFrameLeft) {
    const pins = Math.max(0, target - (getDisplayTotal(player.frames || []) + handicap));
    return pins === 0
      ? { kind: 'safe', pins: 0, phrase: 'nothing' }
      : { kind: 'need', pins, phrase: `${pins} pin${pins === 1 ? '' : 's'}` };
  }

  const need = lastFrameNeed(player, target, handicap);
  if (need.kind !== 'need') return { ...need, phrase: '' };

  const pins = `${need.pins} pin${need.pins === 1 ? '' : 's'}`;
  const onBall = (count) => `${count} pin${count === 1 ? '' : 's'} on this ball`;

  // Part way through the frame a partial rack cannot be said as shots, so the number is the
  // honest way to say what is still needed. A strike or a spare leaves a fresh rack, and the
  // balls behind it are named the way a bowler would say them - "a strike and 6"
  if (need.thrown.length > 0 && !need.freshRack) {
    // The pins still standing cannot bring the target, and the mark alone does not either -
    // the spare is what keeps the frame alive, and a count of pins that are no longer up is
    // never said. A spare that settles it by itself is still read as the pins it takes
    if (!need.openRackWins && !need.markOnlyWins) return { ...need, spareAlive: true, phrase: pins };
    return { ...need, phrase: pins };
  }

  // The cheapest way can ask for a bigger ball than the frame really needs - seven now with a
  // spare and a strike behind it wins as surely as a strike now and seven later. The smaller
  // ask is the one a bowler is owed, so the ball is named first and the mark behind it after,
  // never a strike they do not have to throw
  // The pins behind a mark still have to fall, so a mark alone does not settle it - the ball
  // is said as what keeps the frame alive, and stayAlive carries that reading to the wording
  if (need.next > 0 && need.next < (need.shots[0] || 0)) {
    return { ...need, stayAlive: need.next, phrase: onBall(need.next) };
  }

  // Any mark on the last frame brings it, so there is no one minimum to name - the frame can
  // be won off a strike or a spare of any count. The pins behind the mark still have to fall
  // though, so a need of fifteen is "a mark and 5", never just "a mark". The mark said is the
  // spare, the weaker of the two - a strike that brings the frame with four behind it is never
  // read as four a spare would fall short on
  if (need.markWins) {
    const behind = Math.max(0, (need.sparePins ?? need.pins) - 10);
    // The figure carried beside the wording is the pins the named route needs, so "a mark and
    // 8" is read as 18 - a strike could bring it with fewer, but a number a spare cannot keep
    // is never put next to the mark it is owed
    return {
      ...need,
      shownPins: 10 + behind,
      phrase: behind > 0 ? `a mark and ${behind}` : 'a mark',
      // A mark in the ninth is owed the tenth's first ball or two. A shutout reads straight
      // through them, but a win never guesses at a fill it has not seen, so it is held back
      // to the mark alone until they land
      ninthPending: ninthBonusPending(player.frames || [])
    };
  }

  // From a clean frame the shots are named the way a bowler would say them - "a spare and
  // 7", "a double and 4" - and a need with no shape of its own falls back to the pins
  return { ...need, phrase: needPhrase(need.shots) || pins };
}

/* ---------------------------- how a win is said ---------------------------- */

// Whether the next ball is thrown at a full rack - a frame not yet started, or one left by a
// strike or a spare, is a fresh rack. A mark is only ever on offer off one.
export function freshRackNext(frames = []) {
  for (let i = 0; i < Math.min(frames.length, 10); i++) {
    const balls = getFrameBalls(frames[i] || []);

    if (balls.length === 0) return true;

    // The last frame puts up a fresh rack behind a strike or a spare, and a count on the
    // ball behind it leaves only what is still standing
    if (i === 9) {
      if (balls.length === 1) return balls[0] === 10;
      if (balls.length === 2) return balls[0] === 10 ? balls[1] === 10 : balls[0] + balls[1] === 10;
      return false;
    }

    if (frameKnown(frames[i] || [])) continue;
    return false;
  }

  return true;
}

// A win need said the way a bowler says it: above ten pins it is the marks it takes, so
// thirteen pins is "a mark and 3" - a bare count is only read up to one mark. A shortfall of
// more than twenty is more than two marks, which is no way to say it, so that stays the pins
export function markAndPins(phrase, pins) {
  const count = Number(pins) || 0;
  if (count <= 10 || count > 20) return phrase;
  // A need already named in shots keeps the shape it was said in
  if (!/^\d+ pins?$/.test(String(phrase || ''))) return phrase;

  const rest = count % 10;
  return rest > 0 ? `a mark and ${rest}` : 'two marks';
}
