// Which bowling the sheet is scoring. Duckpin gives a frame three balls and ten-pin two; the
// scoring, the marks and the bonus balls are the same in both, so how many balls a frame is
// given is the only thing the rest of the sheet has to ask about.
export const GAME_TYPES = {
  duckpin: { label: 'Duckpins', ballsPerFrame: 3 },
  tenpin: { label: '10-Pins', ballsPerFrame: 2 }
};

export const GAME_TYPE_OPTIONS = Object.entries(GAME_TYPES)
  .map(([value, { label }]) => ({ value, label }));

// The sheet on screen is the one being scored, so the rules it plays by are held here once,
// set by the page that owns the settings. Every helper reads the same rules without each call
// having to carry them through.
let activeType = 'duckpin';

export function setGameType(type) {
  activeType = GAME_TYPES[type] ? type : 'duckpin';
}

export const getGameType = () => activeType;

export const isTenPin = () => activeType === 'tenpin';

// Boxes the score sheet draws for a frame - the tenth always shows its three, in either game
export function frameBoxCount(frameIndex = 0) {
  if (frameIndex === 9) return 3;
  return GAME_TYPES[activeType].ballsPerFrame;
}
