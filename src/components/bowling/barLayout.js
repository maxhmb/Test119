// The strips that can be moved around the scoreboard, and where they start out: the frame
// numbers and event name against the board, then the win probability band, then the ticker
export const BAR_ITEMS = [
  { id: 'frames', label: 'Frame Numbers & Event Bar' },
  { id: 'winProbability', label: 'Win Probability Bar' },
  { id: 'ticker', label: 'Scrolling Ticker' }
];

// The frame numbers and event name ride the top of the board by default, the band and the
// ticker sit below it
export const DEFAULT_BARS_ABOVE = ['frames'];
export const DEFAULT_BARS_BELOW = ['winProbability', 'ticker'];

const isBar = (id) => BAR_ITEMS.some((item) => item.id === id);

// The frame bar is drawn as the board's own top or bottom row, so it always sits against the
// board - everything else keeps the order it was dropped in
const tidy = (list, side) => {
  const rest = list.filter((id) => id !== 'frames');
  if (!list.includes('frames')) return rest;
  return side === 'above' ? [...rest, 'frames'] : ['frames', ...rest];
};

// Every bar lands somewhere, even in a preset saved before the bars could be moved
export function getBarZones(settings = {}) {
  const aboveList = Array.isArray(settings.barsAbove) ? settings.barsAbove : DEFAULT_BARS_ABOVE;
  const belowList = Array.isArray(settings.barsBelow) ? settings.barsBelow : DEFAULT_BARS_BELOW;
  const above = aboveList.filter((id, index, list) => isBar(id) && list.indexOf(id) === index);
  const below = belowList.filter(
    (id, index, list) => isBar(id) && list.indexOf(id) === index && !above.includes(id)
  );
  BAR_ITEMS.forEach((item) => {
    if (!above.includes(item.id) && !below.includes(item.id)) below.push(item.id);
  });
  return { above: tidy(above, 'above'), below: tidy(below, 'below') };
}
