// Who is on the approach right now. One bowler per match is up, so a team format shows
// one outline per team and a head-to-head pair shows one for the bowler whose turn it is.
import { getFrameBalls } from './ScoreCalculator';
import { TEAM_LAYOUTS } from './StatsCalculator';
import { isTenPin } from './gameRules';

// Head-to-head formats - bowlers paired off against each other
const SOLO_MATCHES = {
  '1v1': [[0, 1]],
  '1v1v1v1': [[0, 1], [2, 3]],
  '1v1v1v1v1v1v1v1': [[0, 1], [2, 3], [4, 5], [6, 7]],
};

export const isSoloFormat = (format) => Boolean(SOLO_MATCHES[format]);

// The bowlers matched up against each other in this format
export function getMatches(format) {
  return SOLO_MATCHES[format] || TEAM_LAYOUTS[format] || [];
}

const isEmptyRoll = (roll) => roll === undefined || roll === '';

// True once the bowler cannot bowl another ball in this frame
export function isFrameDone(frame = [], frameIndex = 0) {
  const balls = getFrameBalls(frame);
  if (balls.length === 0) return false;

  const totalInBox3 = isEmptyRoll(frame[0]) && !isEmptyRoll(frame[2]);
  // Middle box skipped - the last box holds the frame's running total, so the frame is over
  const middleSkippedTotal = !isEmptyRoll(frame[0]) && isEmptyRoll(frame[1]) && !isEmptyRoll(frame[2]);
  if (middleSkippedTotal) return true;
  // The last frame needs its bonus balls before it is over
  if (frameIndex === 9) {
    if (balls.length >= 3 || totalInBox3) return true;
    // A ten-pin tenth with no mark in it is over after two balls
    const marked = balls[0] === 10 || (balls.length >= 2 && balls[0] + balls[1] === 10);
    return isTenPin() && balls.length >= 2 && !marked;
  }

  if (balls[0] === 10) return true;                                  // strike
  if (balls.length >= 2 && balls[0] + balls[1] === 10) return true;  // spare on the first two balls
  if (balls.length >= 3) return true;                                // open frame bowled out
  // A ten-pin frame has only two balls to give
  if (isTenPin() && balls.length >= 2) return true;
  return totalInBox3;
}

// The order a match bowls in. Tournament style (head-to-head) opens with the top bowler,
// then they trade two frames at a time so the bottom bowler finishes first. Everyone else
// bowls one frame at a time down the line and starts again at the top.
function getTurns(bowlers, tournament) {
  if (tournament && bowlers === 2) {
    const order = [0];
    for (let i = 0; i < 9; i++) {
      const bowler = i % 2 === 0 ? 1 : 0;
      order.push(bowler, bowler);
    }
    order.push(0);

    const nextFrame = [0, 0];
    return order.map((bowler) => [bowler, nextFrame[bowler]++]);
  }

  const turns = [];
  for (let frame = 0; frame < 10; frame++) {
    for (let bowler = 0; bowler < bowlers; bowler++) turns.push([bowler, frame]);
  }
  return turns;
}

// Frames a bowler has finished, so a lane pair knows how far along the sheet it is
const framesDone = (player) =>
  (player?.frames || []).reduce((count, frame, index) => (isFrameDone(frame || [], index) ? count + 1 : count), 0);

// How many lane pairs a format can put on the floor - a pair is two bowlers on two lanes, so a
// head to head format works its two scoreboard columns and a team format pairs its teams up
export function getPairCount(matchFormat) {
  const matches = getMatches(matchFormat);
  if (TEAM_LAYOUTS[matchFormat]) return Math.ceil(matches.length / 2);
  // A head to head format puts a lane pair on each of its scoreboard columns, so 1v1v1v1 is two
  // matches on two pairs - the eight-bowler format only has room for two of its four
  return Math.min(2, matches.length);
}

// The matches that share a lane pair. Two teams share one pair, while a head to head format
// bowls a pair per scoreboard column and swaps between the matches in it
function lanePairs(matchFormat, gameCount, pairLimit) {
  const matches = getMatches(matchFormat);

  if (TEAM_LAYOUTS[matchFormat]) {
    const pairs = [];
    for (let i = 0; i < matches.length; i += 2) pairs.push(matches.slice(i, i + 2));
    return pairs;
  }

  const half = gameCount / 2;
  const columns = [0, 1]
    .map((column) => matches.filter((match) => (match[0] < half ? 0 : 1) === column))
    .filter((pair) => pair.length > 0);

  // One lane pair per scoreboard column - with fewer pairs than columns every pair of bowlers
  // takes its turn on the pairs that are open, so they all move through the board
  return columns.length <= pairLimit ? columns : [matches];
}

// The games that share a lane pair, in the order their bowlers step up on it
export function getLaneGroups(matchFormat, gameCount, pairLimit) {
  return lanePairs(matchFormat, gameCount, pairLimit)
    .slice(0, pairLimit)
    .map((group) => group.flat());
}

// The bowler up on one lane of a pair - each lane keeps its own place in the line, so the next
// bowler steps on the moment the one ahead of them on that lane finishes their frame
function laneTurn(group, lane, playerOf) {
  for (let frame = 0; frame < 10; frame++) {
    for (let slot = lane; slot < group.length; slot += 2) {
      const player = playerOf(group[slot]);
      if (player && !isFrameDone(player.frames?.[frame] || [], frame)) return group[slot];
    }
  }
  return null;
}

// The pair furthest behind on the sheet takes the lanes - a frame in progress keeps it up,
// because a pair is only as far along as its slower bowler
const furthestBehind = (matches, playerOf) =>
  matches
    .map((match, order) => ({
      match,
      order,
      done: Math.min(...match.map((gameIndex) => framesDone(playerOf(gameIndex))))
    }))
    .sort((a, b) => a.done - b.done || a.order - b.order)[0].match;

// Game indexes with a bowler up right now - one per match, none once every frame is bowled.
// Bowling side by side, both bowlers of a head to head match are up together, one per lane.
// Only so many lane pairs can be on the floor at once, so the rest wait their turn
export function getUpGameIndexes(games = [], matchFormat, bowlingStyle, simultaneous = false, pairsInUse = 2) {
  const tournament = isSoloFormat(matchFormat) && bowlingStyle !== 'regular';
  const sideBySide = Boolean(simultaneous) && isSoloFormat(matchFormat);
  const teamFormat = Boolean(TEAM_LAYOUTS[matchFormat]);
  const up = [];
  const playerOf = (gameIndex) => games[gameIndex]?.players?.[0];

  const pairLimit = Math.max(1, Number(pairsInUse) || 2);

  // Side by side a lane pair rolls one bowler per lane, and each lane works through the bowlers
  // sharing it on its own - the bowler who follows one of them is up the moment they finish
  if (sideBySide) {
    getLaneGroups(matchFormat, games.length, pairLimit).forEach((group) => {
      [0, 1].forEach((lane) => {
        const gameIndex = laneTurn(group, lane, playerOf);
        if (gameIndex !== null) up.push(gameIndex);
      });
    });
    return up;
  }

  const groups = teamFormat
    ? lanePairs(matchFormat, games.length, pairLimit).slice(0, pairLimit)
    : getMatches(matchFormat).map((match) => [match]);

  groups.forEach((group) => {
    // Two teams bowl a bowler each; a head to head match puts one bowler on the lanes at a time
    const onFloor = teamFormat ? group : [furthestBehind(group, playerOf)];

    onFloor.forEach((match) => {
      const turn = getTurns(match.length, tournament).find(([bowler, frame]) => {
        const player = playerOf(match[bowler]);
        return player && !isFrameDone(player.frames?.[frame] || [], frame);
      });

      if (turn) up.push(match[turn[0]]);
    });
  });

  return up;
}
