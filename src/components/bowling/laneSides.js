// Which lane of the pair each bowler is up on, for the small arrow ahead of the name.
// The scoreboard is two columns of bowlers, each column bowling on its own lane pair.
import { TEAM_LAYOUTS } from './StatsCalculator';
import { getLaneGroups, isFrameDone } from './upNext';

const flip = (side) => (side === 'left' ? 'right' : 'left');

// Frames a bowler has finished - the arrow swaps ends once a frame is over, never mid frame
const framesDone = (frames = []) =>
  frames.filter((frame, index) => Array.isArray(frame) && isFrameDone(frame, index)).length;

// Head to head is a single column; every other format splits its games down the middle
const columnOf = (matchFormat, gameIndex, gameCount) => {
  if (matchFormat === '1v1') return 0;
  return gameIndex < gameCount / 2 ? 0 : 1;
};

// Bowlers count from the top of their own team, so a team alternates its own bowlers
const groupOf = (matchFormat, gameIndex, column) => {
  const layout = TEAM_LAYOUTS[matchFormat];
  if (layout) {
    const team = layout.findIndex((indices) => indices.includes(gameIndex));
    if (team >= 0) return `team-${team}`;
  }
  return `column-${column}`;
};

// The games sharing a lane pair, in the order their bowlers step up on it. One group per pair
// on the floor, so a board with two pairs has two of them
const lanePairsInPlay = (matchFormat, gameCount, settings) =>
  getLaneGroups(matchFormat, gameCount, Math.max(1, Number(settings.pairsInUse) || 2));

// Which lane pair a bowler's game is on - clicking an arrow flips that pair alone, so the two
// sides of a two pair board can start on the same lane or on opposite ones
export function getLanePairIndex(matchFormat, games = [], settings = {}, gameIndex) {
  const groups = lanePairsInPlay(matchFormat, games.length, settings);
  const index = groups.findIndex((list) => list.includes(gameIndex));
  return index >= 0 ? index : 0;
}

export function getLaneSides(matchFormat, games = [], settings = {}) {
  const sides = games.map(() => []);
  if (!settings.showLaneSide) return sides;

  const start = settings.laneSideStart === 'right' ? 'right' : 'left';
  const tournament = settings.bowlingStyle !== 'regular';
  // Bowling side by side, the two sides of a match face each other on opposite lanes - the
  // top bowler of the pair on the left, the bottom one on the right
  const sideBySide = Boolean(settings.simultaneousPlay) && !TEAM_LAYOUTS[matchFormat];
  // The games sharing a lane pair, in the order their bowlers step up on it
  const laneGroups = lanePairsInPlay(matchFormat, games.length, settings);
  // The lane a pair opens on - the board's own starting side, unless that pair's arrow was
  // clicked, which flips that pair and leaves every other pair where it was
  const overrides = settings.laneSideStarts || {};
  const pairStart = (gameIndex) => {
    const index = laneGroups.findIndex((list) => list.includes(gameIndex));
    const side = overrides[index >= 0 ? index : 0];
    return side === 'right' || side === 'left' ? side : start;
  };
  const counts = new Map();

  games.forEach((game, gameIndex) => {
    const column = columnOf(matchFormat, gameIndex, games.length);
    const groupStart = pairStart(gameIndex);
    // The right hand column opens on the opposite lane to the left one
    const columnStart = column === 0 ? groupStart : flip(groupStart);
    const group = groupOf(matchFormat, gameIndex, column);
    const slot = counts.get(group) || 0;
    counts.set(group, slot + (game.players?.length || 1));

    // Where this bowler sits in the lane pair they share - the pair splits the two lanes, so the
    // bowler following one of them steps onto the lane that bowler was on
    const pairIndex = sideBySide
      ? (laneGroups.find((list) => list.includes(gameIndex)) || []).indexOf(gameIndex)
      : 0;

    sides[gameIndex] = (game.players || []).map((player, pIdx) => {
      // Tournament bowlers alternate lanes down the column, regular bowlers share one. Side by side
      // the pair splits from the start lane and each following bowler swaps it
      const alternate = tournament && (slot + pIdx) % 2 === 1;
      const base = sideBySide
        ? (pairIndex % 2 === 1 ? flip(groupStart) : groupStart)
        : (alternate ? flip(columnStart) : columnStart);
      // Every bowler swaps ends at the end of each frame
      return framesDone(player.frames) % 2 === 1 ? flip(base) : base;
    });
  });

  return sides;
}
