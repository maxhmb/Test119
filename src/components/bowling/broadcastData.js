// The handful of readings every board needs, worked out once from the raw game data so the
// desktop preview and the live overlay can never disagree about what the board shows.
import { calculateFrameScores, getTotalScore } from './ScoreCalculator';
import { MATCH_FORMATS } from './matchFormats';

export function getVisibleFrames(start = 0, count = 5) {
  const frames = [];
  for (let i = 0; i < count; i++) {
    if (start + i < 10) frames.push(start + i);
  }
  return frames;
}

// Every game with its frame by frame scores and running total, the shape the board draws from
export function withFrameScores(games = []) {
  return games.map((game) => ({
    ...game,
    scores: (game.players || []).map((player) => {
      const frameScores = calculateFrameScores(player.frames || []);
      return { frameScores, total: getTotalScore(frameScores) };
    })
  }));
}

// The game is over once no bowler is up any more, or every frame on the sheet can be totalled -
// the second covers frames entered as a running total
export function isGameComplete(gamesWithScores = [], upGameIndexes = [], matchFormat = '1v1') {
  const activeGameCount = MATCH_FORMATS[matchFormat] ? MATCH_FORMATS[matchFormat].games : gamesWithScores.length;
  if (upGameIndexes.length === 0) return true;

  return gamesWithScores.slice(0, activeGameCount).every((game) => (
    (game.scores || []).length > 0 &&
    (game.scores || []).every((playerScore) => {
      const frameScores = playerScore.frameScores || [];
      return frameScores.length === 10 &&
        frameScores.every((frameScore) => frameScore !== null && frameScore !== undefined);
    })
  ));
}
