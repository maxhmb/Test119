// The broadcast's name column is one width for every row on the board, so a fitted column has
// to hold the widest line it carries - a bowler's name with the W-L record and handicap that
// ride it, or a team's bar. Each piece is measured in the font and size it is actually drawn in.

// The name cell's own px-3 padding, both sides - the room a name has to fit inside
const PADDING = 24;
// A fitted column never squeezes past this, so even a short name still reads on the board
const MIN_WIDTH = 60;

let measureCanvas = null;

const textWidth = (text, size, weight, family) => {
  if (!text) return 0;
  if (!measureCanvas) measureCanvas = document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  // A browser that will not hand out a drawing surface simply leaves the column at its own
  // width - the board is never allowed to stop drawing over a measurement
  if (!ctx) return 0;
  ctx.font = `${weight || 'normal'} ${size}px ${family || 'sans-serif'}`;
  return ctx.measureText(text).width;
};

// lines: one entry per line, each a list of the pieces that line is made of, so a name and its
// record can be measured with their own weights
export function fitNameColumnWidth(lines, { family, borderWidth = 2, max = 180, min = MIN_WIDTH } = {}) {
  const widest = lines.reduce((widestLine, pieces) => Math.max(
    widestLine,
    pieces.reduce((sum, piece) => sum + textWidth(piece.text, piece.size, piece.weight, family), 0)
  ), 0);

  // One spare pixel: the browser rounds a drawn line up, so a column cut to the exact measure
  // could still clip the last letter
  const fitted = Math.ceil(widest + PADDING + borderWidth * 2) + 1;
  return Math.max(min, Math.min(max, fitted));
}
