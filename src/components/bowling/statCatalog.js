// Every stat popup the app can show, with the wordings it can be said in. The engine and
// the stats drawer both read their sentences from here, so a wording edited once changes
// everywhere it is used.
import { getVariants } from './statWording';

// A stable pick per seed, so the wording varies between bowlers and frames but never
// flickers while the sheet is being typed
export function hashOf(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

const fill = (template, vars) => template.replace(/\{(\w+)\}/g, (match, key) => (
  vars[key] === undefined || vars[key] === null ? match : String(vars[key])
));

// A count said the way it reads in a sentence: 2nd, 3rd, 4th, 11th
export function ordinal(count) {
  const value = Number(count) || 0;
  const tens = value % 100;
  if (tens >= 11 && tens <= 13) return `${value}th`;
  const ones = value % 10;
  if (ones === 1) return `${value}st`;
  if (ones === 2) return `${value}nd`;
  if (ones === 3) return `${value}rd`;
  return `${value}th`;
}

export const STAT_GROUPS = ['Result', 'Lead & Handicap', 'Streaks', 'Tenth Frame', 'Comparisons', 'Totals'];

export const STAT_CATALOG = [
  /* ---------------------------------- result ---------------------------------- */
  {
    id: 'result-win',
    label: 'Final result - win',
    group: 'Result',
    variants: [
      '{winner} wins by {n} pin{s} over {loser}!',
      '{winner} takes it by {n} pin{s} over {loser}!',
      '{winner} beats {loser} by {n} pin{s}!'
    ]
  },
  {
    id: 'result-tie',
    label: 'Final result - tie',
    group: 'Result',
    variants: [
      '{a} and {b} finish all square.',
      '{a} and {b} end up tied.'
    ]
  },

  /* ------------------------------ lead & handicap ------------------------------ */
  {
    id: 'lead-taken',
    label: 'Lead taken',
    group: 'Lead & Handicap',
    variants: [
      '{name} has taken the lead by {n} pin{s}!',
      '{name} takes the lead, up {n} pin{s}!'
    ]
  },
  {
    id: 'hdcp-full',
    label: 'Handicap wiped out',
    group: 'Lead & Handicap',
    variants: [
      "{name} has wiped out {opponent}'s {n}-pin handicap. It's all scratch from here.",
      '{name} has erased all {n} pins of {opponent}\'s handicap. It\'s all scratch from here.'
    ]
  },
  {
    id: 'hdcp-part',
    label: 'Handicap made up (part)',
    group: 'Lead & Handicap',
    variants: [
      '{name} has made up {n}% of {opponent}\'s {cushion}-pin handicap.',
      '{name} has clawed back {n}% of {opponent}\'s {cushion}-pin handicap.'
    ]
  },

  /* --------------------------------- streaks --------------------------------- */
  {
    id: 'strike-double',
    label: 'Strike streak - double',
    group: 'Streaks',
    variants: [
      'A huge double for {name}!',
      '{name} doubles up - two strikes in a row!',
      'That is two straight strikes for {name}.'
    ]
  },
  {
    id: 'strike-turkey',
    label: 'Strike streak - turkey',
    group: 'Streaks',
    variants: [
      '{name} with a turkey - three straight strikes!',
      'Three in a row! {name} is cooking now.',
      "That's a turkey for {name}!"
    ]
  },
  {
    id: 'strike-bagger',
    label: 'Strike streak - four or more',
    group: 'Streaks',
    variants: [
      '{name} is on a {word}-bagger - {n} straight strikes!',
      '{n} in a row for {name} - a {word}-bagger!',
      'Make it {n}! {name} with a {word}-bagger.'
    ]
  },
  {
    id: 'spare-streak',
    label: 'Spares in a row',
    group: 'Streaks',
    variants: [
      'That is {n} spares in a row for {name}.',
      '{n} straight spares for {name}!',
      '{name} has picked up {n} spares in a row.'
    ]
  },
  {
    id: 'mark-streak',
    label: 'Frames marked in a row',
    group: 'Streaks',
    variants: [
      '{name} has marked {n} straight frames.',
      '{name} is on a {n}-frame mark streak.'
    ]
  },
  {
    id: 'open-streak',
    label: 'Frames without a mark',
    group: 'Streaks',
    variants: [
      '{name} has gone {n} frames without a mark.',
      '{name} has {n} open frames in a row.'
    ]
  },
  {
    id: 'first-strike',
    label: 'First strike for a bowler',
    group: 'Streaks',
    variants: [
      '{name} has thrown their first strike of the game.',
      "That's {name}'s first strike of the game."
    ]
  },
  {
    id: 'first-strike-game',
    label: 'First strike of the match',
    group: 'Streaks',
    variants: ['The first strike of the game goes to {name}.']
  },
  {
    id: 'first-spare',
    label: 'First spare for a bowler',
    group: 'Streaks',
    variants: ['{name} has picked up their first spare of the game.']
  },
  {
    id: 'first-spare-game',
    label: 'First spare of the game',
    group: 'Streaks',
    variants: ['The first spare of the game goes to {name}.']
  },
  {
    id: 'all-wood',
    label: 'Still all wood',
    group: 'Streaks',
    variants: [
      '{name} is still all wood through {n} frames.',
      '{name} has not dropped a pin through {n} frames.'
    ]
  },
  {
    id: 'lost-wood',
    label: 'All wood game lost',
    group: 'Streaks',
    variants: [
      '{name} has lost their all wood game.',
      'The all wood game is gone for {name}.'
    ]
  },
  {
    id: 'all-mark',
    label: 'Every frame marked',
    group: 'Streaks',
    variants: [
      '{name} has marked all {n} frames so far.',
      '{name} has a mark in every one of the {n} frames.'
    ]
  },
  {
    id: 'carry-team',
    label: 'Carrying the team',
    group: 'Streaks',
    variants: [
      '{name} has {n} mark{s} - more than the rest of {team} combined ({rest}).',
      '{name} has more marks than the rest of {team} put together - {n} to {rest}.'
    ]
  },

  /* ------------------------------- tenth frame ------------------------------- */
  {
    id: 'tenth-strike-alive',
    label: '10th - strike to stay alive',
    group: 'Tenth Frame',
    variants: [
      '{name} needs a strike on this ball to stay alive.',
      '{name} has to strike here to stay alive.'
    ]
  },
  {
    id: 'tenth-strike-win',
    label: '10th - strike to win',
    group: 'Tenth Frame',
    variants: [
      '{name} needs a strike on this ball to win it.',
      '{name} has to strike here for the win.'
    ]
  },
  {
    id: 'tenth-ball-mark',
    label: '10th - pins on this ball, then a mark',
    group: 'Tenth Frame',
    variants: [
      '{name} needs at least {n} on this ball, followed by a mark.',
      '{name} needs {n} or more here, then a mark behind it.'
    ]
  },
  {
    id: 'tenth-ball-alive',
    label: '10th - pins on this ball to stay alive',
    group: 'Tenth Frame',
    variants: [
      '{name} needs at least {n} pin{s} on this ball to stay alive.',
      '{name} has to find {n} or more here to stay alive.'
    ]
  },
  {
    id: 'tenth-shots',
    label: '10th - shots needed to win',
    group: 'Tenth Frame',
    variants: [
      '{name} needs {shape} to win.',
      '{name} has to find {shape} to win it.'
    ]
  },
  {
    id: 'tenth-pins',
    label: '10th - pins to win',
    group: 'Tenth Frame',
    variants: ['{name} needs {n} pin{s} to win.']
  },
  {
    id: 'tenth-spare-alive',
    label: '10th - spare to stay alive',
    group: 'Tenth Frame',
    variants: [
      '{name} must make this spare to stay alive.',
      '{name} has to convert this spare to stay alive.'
    ]
  },
  {
    id: 'tenth-ball-win',
    label: '10th - pins on this ball to win',
    group: 'Tenth Frame',
    variants: ['{name} needs {n} pin{s} on this ball to win.']
  },
  {
    id: 'tenth-ball-tie',
    label: '10th - pins on this ball to tie',
    group: 'Tenth Frame',
    variants: ['{name} needs {n} pin{s} on this ball to tie.']
  },
  {
    id: 'tenth-won',
    label: '10th - win secured',
    group: 'Tenth Frame',
    variants: [
      '{name} has won it!',
      'That is the win for {name}!'
    ]
  },
  {
    id: 'pins-to-win',
    label: 'Pins needed to win (bowling last)',
    group: 'Tenth Frame',
    variants: [
      '{name} needs {shape} to win.',
      '{name} needs {shape} for the win.'
    ]
  },
  {
    id: 'pins-to-tie',
    label: 'Pins needed to tie (bowling last)',
    group: 'Tenth Frame',
    variants: [
      '{name} needs {shape} to tie.',
      '{name} needs {shape} to tie it up.'
    ]
  },
  {
    id: 'shutout-pins',
    label: 'Pins needed to shut out (bowling first)',
    group: 'Tenth Frame',
    variants: [
      '{name} needs {shape} to shut {opponent} out.',
      '{name} needs {shape} to close {opponent} out.'
    ]
  },
  {
    id: 'shutout-complete',
    label: 'Win already secured',
    group: 'Tenth Frame',
    variants: [
      '{name} has already shut out {opponent}!',
      '{name} has clinched the win over {opponent}.',
      "{opponent} can't catch {name} - shutout complete!"
    ]
  },

  /* -------------------------------- comparisons -------------------------------- */
  {
    id: 'cmp-marks',
    label: 'Comparison - marks',
    group: 'Comparisons',
    variants: ['{high} has {n} mark{s} compared to {other} for {low}.']
  },
  {
    id: 'cmp-strikes',
    label: 'Comparison - strikes',
    group: 'Comparisons',
    variants: ['{high} has struck {n} time{s} compared to {other} for {low}.']
  },
  {
    id: 'cmp-spares',
    label: 'Comparison - spares',
    group: 'Comparisons',
    variants: ['{high} has {n} spare{s} compared to {other} for {low}.']
  },
  {
    id: 'cmp-wood',
    label: 'Comparison - wood dropped',
    group: 'Comparisons',
    variants: ['{high} has dropped {n} pin{s} of wood compared to {other} for {low}.']
  },
  {
    id: 'cmp-spare-avg',
    label: 'Comparison - pins after a spare',
    group: 'Comparisons',
    variants: ['{high} averages {n} pins after a spare compared to {other} for {low}.']
  },
  {
    id: 'cmp-strike-avg',
    label: 'Comparison - pins after a strike',
    group: 'Comparisons',
    variants: ['{high} averages {n} pins after a strike compared to {other} for {low}.']
  },
  {
    id: 'cmp-mark-pct',
    label: 'Comparison - mark percentage',
    group: 'Comparisons',
    variants: ['{high} has marked {n}% of frames compared to {other}% for {low}.']
  },
  {
    id: 'recent-marks',
    label: 'Comparison - marks in the last few frames',
    group: 'Comparisons',
    variants: ['{high} has {n} mark{s} in the last {f} frames compared to {other} for {low}.']
  },
  {
    id: 'team-mark-frame',
    label: 'Team - every bowler marked the frame',
    group: 'Comparisons',
    variants: [
      '{name} marks out the {ord} frame.',
      '{name} marks out the {ord} - every bowler in it.',
      '{name} puts a mark on the board from all {n} bowlers in the {ord} frame.'
    ]
  },

  /* ---------------------------------- totals ---------------------------------- */
  {
    id: 'strikes-count',
    label: 'Strike count',
    group: 'Totals',
    variants: [
      '{name} has {n} strike{s} this game.',
      '{name} has struck {n} time{s} this game.',
      "That's {n} strike{s} for {name}."
    ]
  },
  {
    id: 'spares-count',
    label: 'Spare count',
    group: 'Totals',
    variants: [
      '{name} picks up their {ord} spare of the game.',
      '{name} has their {ord} spare.',
      "That's the {ord} spare for {name}."
    ]
  },
  {
    id: 'marks-count',
    label: 'Mark count',
    group: 'Totals',
    variants: [
      '{name} has {n} mark{s} this game.',
      '{name} has {n} mark{s} so far.',
      "That's {n} mark{s} for {name}."
    ]
  },
  {
    id: 'open-count',
    label: 'Open frames',
    group: 'Totals',
    variants: [
      '{name} has {n} open frame{s} this game.',
      '{name} has left {n} frame{s} open so far.',
      "That's {n} open frame{s} for {name}."
    ]
  },
  {
    id: 'avg-spare',
    label: 'Average pins after a spare',
    group: 'Totals',
    variants: [
      '{name} averages {n} pins on the ball after a spare.',
      'After a spare, {name} knocks down {n} pins on average.',
      '{name} is averaging {n} pins on the first ball after a spare.'
    ]
  },
  {
    id: 'avg-strike',
    label: 'Average pins after a strike',
    group: 'Totals',
    variants: [
      '{name} averages {n} pins over the two balls after a strike.',
      'After a strike, {name} adds {n} pins on average.',
      '{name} is averaging {n} pins on the two balls following a strike.'
    ]
  },
  {
    id: 'wood-count',
    label: 'Wood left standing',
    group: 'Totals',
    variants: [
      '{name} has left {n} pin{s} of wood this game.',
      '{name} has {n} pin{s} standing so far.',
      "That's {n} pin{s} dropped for {name}."
    ]
  },
  {
    id: 'wood-count-team',
    label: 'Wood left standing (and who dropped it)',
    group: 'Totals',
    variants: [
      '{name} has left {n} pin{s} standing so far, {of} of which are from {who}.',
      '{name} has {n} pin{s} of wood on the sheet - {who} accounts for {of} of them.',
      "That's {n} pin{s} dropped for {name}, with {who} leaving {of}."
    ]
  },
  {
    id: 'crossed-200',
    label: 'Crossed 200 (scratch)',
    group: 'Totals',
    variants: [
      '{name} has crossed 200! {n} on the sheet.',
      'That is 200 for {name} - {n} and counting.',
      '{name} breaks the 200 mark with {n}.'
    ]
  },
  {
    id: 'final-total',
    label: 'Final total (200 or better)',
    group: 'Totals',
    variants: [
      '{name} finishes with {n} - what a game!',
      'That is a {n} game for {name}!',
      '{name} closes it out with {n}!'
    ]
  },
  {
    id: 'all-wood-potential',
    label: 'Potential all wood game',
    group: 'Totals',
    variants: ['{name} - Potential All Wood Game!']
  }
];

const STAT_BY_ID = new Map(STAT_CATALOG.map((stat) => [stat.id, stat]));

// The sentence for a stat, in the wording the user has saved for it
export function statMessage(id, vars = {}, seed = '') {
  const stat = STAT_BY_ID.get(id);
  if (!stat) return '';

  const variants = getVariants(stat);
  const index = hashOf(seed || JSON.stringify(vars)) % variants.length;
  return fill(variants[index], vars);
}

// The same, picked at random - used when a stat is tapped by hand
export function randomStatMessage(id, vars = {}) {
  const stat = STAT_BY_ID.get(id);
  if (!stat) return '';

  const variants = getVariants(stat);
  return fill(variants[Math.floor(Math.random() * variants.length)], vars);
}

// The placeholders a stat's wording can use, for the editor to show
export function statPlaceholders(stat) {
  const found = new Set();
  stat.variants.forEach((variant) => {
    [...variant.matchAll(/\{(\w+)\}/g)].forEach((match) => found.add(match[1]));
  });
  return [...found];
}
