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

export function getLaneSides(matchFormat, games = [], settings = {}) {
  const sides = games.map(() => []);
  if (!settings.showLaneSide) return sides;

  const start = settings.laneSideStart === 'right' ? 'right' : 'left';
  const tournament = settings.bowlingStyle !== 'regular';
  // Bowling side by side, the two sides of a match face each other on opposite lanes - the
  // top bowler of the pair on the left, the bottom one on the right
  const sideBySide = Boolean(settings.simultaneousPlay) && !TEAM_LAYOUTS[matchFormat];
  // The games sharing a lane pair, in the order their bowlers step up on it
  const laneGroups = sideBySide
    ? getLaneGroups(matchFormat, games.length, Math.max(1, Number(settings.pairsInUse) || 2))
    : [];
  const counts = new Map();

  games.forEach((game, gameIndex) => {
    const column = columnOf(matchFormat, gameIndex, games.length);
    // The right hand column opens on the opposite lane to the left one
    const columnStart = column === 0 ? start : flip(start);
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
        ? (pairIndex % 2 === 1 ? flip(start) : start)
        : (alternate ? flip(columnStart) : columnStart);
      // Every bowler swaps ends at the end of each frame
      return framesDone(player.frames) % 2 === 1 ? flip(base) : base;
    });
  });

  return sides;
}
