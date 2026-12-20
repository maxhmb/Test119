// Handicap helper - reads the HDCP figure from the score input

export function getHandicap(player) {
  const value = parseInt(player?.info, 10);
  return Number.isNaN(value) ? 0 : value;
}
