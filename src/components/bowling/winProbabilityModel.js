// How likely each side of a match is to finish in front: the rest of the match is bowled
// out thousands of times with each bowler's own strike and spare rates, and the share of
// those simulated games a side finishes ahead is its chance of winning. Simulating the
// actual balls rather than a projected total means marks still waiting on bonus balls are
// resolved the way the rules resolve them, and a streaky bowler swings more than a steady one.
import { calculateFrameScores, getDisplayTotal, getFrameBalls } from './ScoreCalculator';
import { getHandicap } from './handicap';
import { TEAM_LAYOUTS, maxFinalScore } from './StatsCalculator';
import { getMatches } from './upNext';
import { isTenPin } from './gameRules';

const FRAMES = 10;
const SIMULATIONS = 2000;

// What a bowler leans on until their own sheet has enough frames to speak for itself
const STRIKE_PRIOR = 0.08;
const STRIKE_WEIGHT = 8;
const SPARE_PRIOR = 0.25;
const SPARE_WEIGHT = 6;

// How often a ball that fails to clear the rack leaves each pin count standing
const PIN_WEIGHTS = [1, 1, 2, 3, 3, 4, 5, 6, 7, 6];

// The same game state always draws the same number, so a redraw never makes the odds flicker
let cached = { key: null, value: null };

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

// Two numbers stirred into one seed - each simulated game gets its own, drawn off the sheet
// the side is actually bowling rather than off the whole board
function mix(a, b) {
  let hash = (a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35) >>> 0;
  return (hash ^ (hash >>> 16)) >>> 0;
}

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Pins left standing by a ball that doesn't clear the rack, weighted low counts rare
function samplePins(rand, lowest, highest) {
  const low = Math.max(0, lowest);
  const high = Math.max(low, highest);
  let total = 0;
  for (let pins = low; pins <= high; pins++) total += PIN_WEIGHTS[pins] || 1;
  let pick = rand() * total;
  for (let pins = low; pins <= high; pins++) {
    pick -= PIN_WEIGHTS[pins] || 1;
    if (pick <= 0) return pins;
  }
  return high;
}

// Strike rate and spare conversion read off the frames bowled so far
function getRates(frames = []) {
  let bowled = 0;
  let strikes = 0;
  let spareTries = 0;
  let spares = 0;

  frames.slice(0, FRAMES).forEach((frame) => {
    const balls = getFrameBalls(frame || []);
    if (!balls.length) return;
    bowled += 1;
    if (balls[0] === 10) {
      strikes += 1;
      return;
    }
    if (balls.length >= 2) {
      spareTries += 1;
      if (balls[0] + balls[1] === 10) spares += 1;
    }
  });

  const strike = (strikes + STRIKE_PRIOR * STRIKE_WEIGHT) / (bowled + STRIKE_WEIGHT);
  const spare = (spares + SPARE_PRIOR * SPARE_WEIGHT) / (spareTries + SPARE_WEIGHT);

  return {
    strike,
    spare,
    // How far the real rate could sit either side of that reading - wide while only a frame
    // or two has been bowled, tight once the sheet has filled in
    strikeSpread: Math.sqrt((strike * (1 - strike)) / (bowled + STRIKE_WEIGHT)),
    spareSpread: Math.sqrt((spare * (1 - spare)) / (spareTries + SPARE_WEIGHT))
  };
}

// A standard normal draw from two uniforms
function gauss(rand) {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

// However the draw lands, it stays a believable duckpin rate
const clampRate = (rate) => Math.min(0.85, Math.max(0.01, rate));

// A frame is over after a strike, a spare on the first two balls, or its last ball - the
// third in duckpin, the second in ten-pin. The tenth always gets its bonus balls.
function frameIsDone(balls, isTenth) {
  if (!balls.length) return false;
  const marked = balls[0] === 10 || (balls.length >= 2 && balls[0] + balls[1] === 10);
  if (isTenth) return balls.length >= 3 || (isTenPin() && balls.length >= 2 && !marked);
  if (marked) return true;
  return balls.length >= (isTenPin() ? 2 : 3);
}

// Bowl a frame out from wherever it stands, one ball at a time
function simulateFrame(existing, isTenth, rates, rand) {
  const balls = [];
  let standing = 10;
  let ballsInRack = 0;

  const bowl = (pins) => {
    balls.push(pins);
    standing -= pins;
    ballsInRack += 1;
    if (standing <= 0) {
      standing = 10;
      ballsInRack = 0;
    }
  };

  existing.forEach(bowl);

  while (!frameIsDone(balls, isTenth)) {
    let pins;
    if (ballsInRack === 0) {
      pins = rand() < rates.strike ? 10 : samplePins(rand, 0, 9);
    } else if (rand() < rates.spare) {
      pins = standing;
    } else {
      pins = samplePins(rand, 0, Math.max(0, standing - 1));
    }
    bowl(pins);
  }

  return balls;
}

// The sheet holds a running pin count per frame, so a simulated frame is written that way
function encodeFrame(balls) {
  if (!balls.length) return [];
  if (balls[0] === 10) {
    const boxes = ['X'];
    let running = 0;
    for (let i = 1; i < balls.length; i++) {
      running += balls[i];
      boxes.push(running);
    }
    return boxes;
  }
  if (balls.length >= 2 && balls[0] + balls[1] === 10) {
    const boxes = [balls[0], '/'];
    let running = 0;
    for (let i = 2; i < balls.length; i++) {
      running += balls[i];
      boxes.push(running);
    }
    return boxes;
  }
  const boxes = [];
  let running = 0;
  balls.forEach((pins) => {
    running += pins;
    boxes.push(running);
  });
  return boxes;
}

// The balls already bowled in each frame, read once and bowled out again and again
function getBowlerBalls(player) {
  return (player?.frames || []).slice(0, FRAMES).map((frame) => getFrameBalls(frame || []));
}

// The balls alone identify a sheet - trailing frames with nothing in them are not part of it,
// so a score that was cleared out reads exactly as it did before it was ever typed
function sheetKey(bowled = []) {
  const balls = [...bowled];
  while (balls.length && !balls[balls.length - 1].length) balls.pop();
  return JSON.stringify(balls);
}

function bowlOutSheet(bowled, rates, rand) {
  const sheet = [];
  for (let index = 0; index < FRAMES; index++) {
    sheet.push(encodeFrame(simulateFrame(bowled[index] || [], index === FRAMES - 1, rates, rand)));
  }
  return getDisplayTotal(sheet);
}

// A bowler who has already bowled out every frame finishes on the same total every time
function getFinishedTotal(player) {
  const frames = (player?.frames || []).slice(0, FRAMES);
  if (frames.length < FRAMES) return null;
  const scores = calculateFrameScores(frames);
  if (scores.some((score) => score === null || score === undefined)) return null;
  return getDisplayTotal(frames);
}

export function getWinProbabilities({ games = [], matchFormat, teamHandicaps = [] }) {
  const key = JSON.stringify({
    format: matchFormat,
    handicaps: teamHandicaps,
    games: games.map((game) => (game?.players || []).map((player) => [player?.frames, player?.info])),
  });
  if (cached.key === key) return cached.value;

  // Every bowler's finishing totals are simulated once and reused by each comparison
  const sides = games.map((game, index) => {
    const player = game?.players?.[0];
    const finished = getFinishedTotal(player);
    const bowled = getBowlerBalls(player);
    return {
      handicap: getHandicap(player),
      finished,
      // The side's own balls and its own row are the whole of its seed: another match being
      // filled in never moves this one's odds, however many scores land elsewhere on the board
      seed: mix(hashText(sheetKey(bowled)), index + 1),
      rates: finished === null ? getRates(player?.frames) : null,
      bowled: finished === null ? bowled : null,
      // How many frames the sheet actually holds - the handicap leans on the prior until they
      // fill in
      bowledFrames: bowled.filter((balls) => balls.length).length
    };
  });

  const totals = sides.map((side) => {
    const scores = new Float64Array(SIMULATIONS);
    if (side.finished !== null) scores.fill(side.finished + side.handicap);
    return scores;
  });

  // Each side draws from its own stream, so the luck of the two sides is independent and the gap
  // between them is a real one. Sharing one stream would cancel the luck out and read a lead of a
  // few pins as a near certainty nine frames from home.
  for (let i = 0; i < SIMULATIONS; i++) {
    sides.forEach((side, index) => {
      if (side.finished !== null) return;
      // A rate read off a frame or two is a guess, not a fact, so every simulated game draws
      // its own rates from the spread those frames allow. Early on that spread is wide and one
      // strike or one open frame hardly moves the odds; by the tenth it has narrowed right in.
      const rateRand = makeRandom(mix(side.seed, i + 1));
      const rates = {
        strike: clampRate(side.rates.strike + gauss(rateRand) * side.rates.strikeSpread),
        spare: clampRate(side.rates.spare + gauss(rateRand) * side.rates.spareSpread)
      };
      totals[index][i] = bowlOutSheet(side.bowled, rates, makeRandom(mix(side.seed, SIMULATIONS + i))) + side.handicap;
    });
  }

  const sideTotals = (indices, handicap, pull = 0) => {
    const side = new Float64Array(SIMULATIONS);
    side.fill(handicap);
    indices.forEach((index) => {
      const scores = totals[index];
      if (!scores) return;
      for (let i = 0; i < SIMULATIONS; i++) side[i] += scores[i];
    });
    // The part of the handicap the prior is carrying is handed straight back, so those strokes
    // only even the game up instead of winning it
    if (pull) {
      for (let i = 0; i < SIMULATIONS; i++) side[i] -= pull;
    }
    return side;
  };

  // Every handicap a side carries, team strokes included
  const sideHandicapOf = (indices, handicap) => indices
    .reduce((total, index) => total + (sides[index]?.handicap || 0), handicap);

  // How much of a side's handicap rests on the prior alone. A bowler with frames on the sheet
  // has earned their strokes, so their handicap stands; a bowler with none is only assumed to
  // be that much stronger, and that assumption fades as the frames come in - exactly the way
  // the rates themselves lean on the prior.
  const priorShare = (indices) => {
    if (!indices.length) return 0;
    const share = indices.reduce((sum, index) => {
      const side = sides[index];
      if (!side) return sum;
      const leaned = STRIKE_WEIGHT / (side.bowledFrames + STRIKE_WEIGHT);
      const left = Math.max(0, FRAMES - side.bowledFrames) / FRAMES;
      return sum + leaned * left;
    }, 0);
    return share / indices.length;
  };

  // The share of the simulated games the first side finishes in front of the second
  const shareOf = (mine, theirs) => {
    let wins = 0;
    for (let i = 0; i < SIMULATIONS; i++) {
      if (mine[i] > theirs[i]) wins += 1;
      else if (mine[i] === theirs[i]) wins += 0.5;
    }
    return wins / SIMULATIONS;
  };

  // What a side already has, and the most it can still reach - a side that can no longer be
  // caught is the only one that ever reads a full 100%
  const sideBounds = (indices, handicap) => {
    let low = handicap;
    let high = handicap;
    indices.forEach((index) => {
      const player = games[index]?.players?.[0];
      const frames = player?.frames || [];
      const current = getDisplayTotal(frames);
      low += current;
      // Blank boxes are not balls - a row that was cleared out leaves the ceiling where it was
      const hasBalls = frames.some((frame) => getFrameBalls(frame || []).length > 0);
      high += hasBalls ? Math.max(current, maxFinalScore(player)) : Infinity;
    });
    return { low, high };
  };

  // A game still in the balance stays off the ends of the bar, however lopsided the sims read
  const settledShare = (share, mine, theirs) => {
    if (mine.low > theirs.high || theirs.low > mine.high) return share >= 0.5 ? 1 : 0;
    return Math.min(0.99, Math.max(0.01, share));
  };

  // Exactly what a side has on the sheet, handicap included
  const sideSheet = (indices, handicap) => ({
    handicap,
    players: indices.map((index) => {
      const player = games[index]?.players?.[0];
      return [player?.frames || [], getHandicap(player)];
    })
  });

  // How much of the simulation's reading to believe: a frame or two is a thin look at a bowler,
  // so early on the odds are held near level and only lean on the sheets as they fill in. By
  // the last frames the reading is taken as it is. The side that has bowled the least sets the
  // pace, since the thinner of the two sheets is what the guess actually rests on
  const confidence = (mineIndices, theirIndices) => {
    const progressed = (indices) => (indices.length
      ? Math.max(...indices.map((index) => sides[index]?.bowledFrames || 0))
      : 0);
    const least = Math.min(progressed(mineIndices), progressed(theirIndices));
    return 0.3 + 0.7 * Math.min(1, least / FRAMES);
  };

  // The odds of the first side finishing in front of the second
  const shareFor = (mineIndices, mineHandicap, theirIndices, theirHandicap) => {
    // Two sides on the same sheet are dead level - the same game either way, so the odds are
    // exact instead of a roll of the dice
    const sameSheet = JSON.stringify(sideSheet(mineIndices, mineHandicap))
      === JSON.stringify(sideSheet(theirIndices, theirHandicap));
    if (sameSheet) return 0.5;
    // Not a ball bowled on either side yet. The handicap is there to level the game, so there
    // is nothing between the two sides to weigh up - the match starts dead level
    const untouched = (indices) => indices.every((index) => !sides[index]?.bowledFrames);
    if (untouched(mineIndices) && untouched(theirIndices)) return 0.5;
    // Handicap strokes are there to level the game, so the side giving them away is the stronger
    // one. Until the sheets fill in, that is all we know of the gap, so both sides are measured
    // from the lower handicap and the strokes a side receives are matched by the pins the prior
    // says it gives away - the game starts dead level instead of handing the win to whoever
    // holds the higher handicap. As the frames come in the strokes stand on their own and the
    // gap is left to the sheets.
    const mineHcp = sideHandicapOf(mineIndices, mineHandicap);
    const theirHcp = sideHandicapOf(theirIndices, theirHandicap);
    const floor = Math.min(mineHcp, theirHcp);
    const raw = shareOf(
      sideTotals(mineIndices, mineHandicap, (mineHcp - floor) * priorShare(mineIndices)),
      sideTotals(theirIndices, theirHandicap, (theirHcp - floor) * priorShare(theirIndices))
    );
    // Held towards level by however little has been bowled - a decided game still reads its
    // own result, because a side that can no longer be caught settles below
    const held = 0.5 + (raw - 0.5) * confidence(mineIndices, theirIndices);
    return settledShare(
      held,
      sideBounds(mineIndices, mineHandicap),
      sideBounds(theirIndices, theirHandicap)
    );
  };

  const result = { byGame: {}, byTeam: {} };

  if (TEAM_LAYOUTS[matchFormat]) {
    const layouts = TEAM_LAYOUTS[matchFormat] || [];
    for (let teamIndex = 0; teamIndex + 1 < layouts.length; teamIndex += 2) {
      const share = shareFor(
        layouts[teamIndex],
        parseInt(teamHandicaps[teamIndex], 10) || 0,
        layouts[teamIndex + 1],
        parseInt(teamHandicaps[teamIndex + 1], 10) || 0
      );
      // Both bars of a pair read the same way round: the team above on the left
      const pair = { share, other: 1 - share };
      result.byTeam[teamIndex] = pair;
      result.byTeam[teamIndex + 1] = pair;
    }
    cached = { key, value: result };
    return result;
  }

  getMatches(matchFormat).forEach((match) => {
    if (match.length < 2) return;
    const share = shareFor([match[0]], 0, [match[1]], 0);
    // Keyed by the bottom bowler of the pair - the bar sits under their row
    result.byGame[match[1]] = { share, other: 1 - share };
  });

  cached = { key, value: result };
  return result;
}
