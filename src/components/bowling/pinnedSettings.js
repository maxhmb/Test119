import React from 'react';

// The fonts offered everywhere a font can be picked
export const FONTS = [
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Montserrat, sans-serif', label: 'Montserrat' },
  { value: '"Montserrat", sans-serif; font-weight: 800', label: 'Montserrat ExtraBold' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Courier New, monospace', label: 'Courier New' },
  { value: 'Arial, sans-serif', label: 'Arial' },
  { value: 'Verdana, sans-serif', label: 'Verdana' },
  { value: 'Trebuchet MS, sans-serif', label: 'Trebuchet' },
  { value: 'Times New Roman, serif', label: 'Times New Roman' },
  { value: 'Palatino, serif', label: 'Palatino' }
];

const ALIGN = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' }
];

const SLIDES = [
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' }
];

// Every setting that can be pinned to the top bar, and the control that edits it up there:
// a number, a colour, a switch or a short list. `short` is the tag shown beside it - always
// two or three words, so a pin reads as the setting it edits rather than a single vague word.
export const PINNABLE_SETTINGS = {
  /* ------------------------------ appearance ------------------------------ */
  pageBackgroundColor: { label: 'Page Background Color', short: 'Page Background', type: 'color' },
  backgroundColor: { label: 'Scoreboard Background Color', short: 'Board Background', type: 'color' },
  borderColor: { label: 'Border & Text Color', short: 'Border & Text', type: 'color' },
  fontFamily: { label: 'Font Family', short: 'Font Family', type: 'select', options: FONTS },
  borderWidth: { label: 'Border Width', short: 'Border Width', type: 'number', min: 1, max: 6, step: 1 },
  playerNameSize: { label: 'Bowler Name Size', short: 'Name Size', type: 'number', min: 10, max: 28, step: 1 },
  playerNameBold: { label: 'Bowler Name Bold', short: 'Name Bold', type: 'toggle' },
  fitNameColumn: { label: 'Shrink the Name Column to Fit the Longest Name', short: 'Fit Name Column', type: 'toggle' },
  playerInfoSize: { label: 'Bowler Info Size', short: 'Info Size', type: 'number', min: 6, max: 20, step: 1 },
  playerInfoColor: { label: 'Bowler Info Color (W-L, HDCP)', short: 'Info Color', type: 'color' },
  playerInfoBold: { label: 'Bowler Info Bold', short: 'Info Bold', type: 'toggle' },
  frameNumberSize: { label: 'Frame Number Size', short: 'Frame # Size', type: 'number', min: 8, max: 20, step: 1 },
  frameNumberBarHeight: { label: 'Frame Number Bar Height', short: 'Frame Bar Height', type: 'number', min: 10, max: 40, step: 1 },
  frameNumberColor: { label: 'Frame Number Color', short: 'Frame # Color', type: 'color' },
  frameNumberBold: { label: 'Frame Number Bold', short: 'Frame # Bold', type: 'toggle' },
  frameScoreSize: { label: 'Frame Score Size', short: 'Score Size', type: 'number', min: 10, max: 24, step: 1 },
  frameScoreBold: { label: 'Frame Score Bold', short: 'Score Bold', type: 'toggle' },
  nameAlignment: { label: 'Name/Event Text Alignment', short: 'Text Align', type: 'select', options: ALIGN },
  visibleFrameCount: { label: 'Visible Frames', short: 'Frames Shown', type: 'number', min: 3, max: 10, step: 1 },
  lockFrameShape: { label: 'Lock Frames as Even Boxes', short: 'Even Boxes', type: 'toggle' },
  showTotalColumn: { label: 'Always Show the TOTAL Box', short: 'TOTAL Box', type: 'toggle' },
  teamNameBold: { label: 'Team Name Bold', short: 'Team Bold', type: 'toggle' },
  totalSize: { label: 'HDCP & TOTAL Size', short: 'HDCP/TOTAL Size', type: 'number', min: 8, max: 24, step: 1 },
  totalBold: { label: 'TOTAL Bold', short: 'TOTAL Bold', type: 'toggle' },
  hdcpBold: { label: 'HDCP Bold', short: 'HDCP Bold', type: 'toggle' },

  /* ------------------------------ highlighting ------------------------------ */
  highlightActiveGame: { label: 'Blinking Outline on the Bowler Up', short: 'Bowler Up Outline', type: 'toggle' },
  outlineColor: { label: 'Outline Color', short: 'Outline Color', type: 'color' },
  outlineWidth: { label: 'Outline Thickness', short: 'Outline Thickness', type: 'number', min: 1, max: 10, step: 1 },
  outlineSpeed: { label: 'Blink Speed', short: 'Blink Speed', type: 'number', min: 0.2, max: 3, step: 0.1 },
  bowlingStyle: {
    label: 'Bowling Style (1v1)',
    short: 'Bowling Style',
    type: 'select',
    options: [{ value: 'tournament', label: 'Tournament' }, { value: 'regular', label: 'Regular' }]
  },
  showLaneSide: { label: 'Show Lane Arrows Beside Each Name', short: 'Arrows', type: 'toggle' },
  simultaneousPlay: { label: 'Both Bowlers Bowl Side by Side', short: 'Side by Side', type: 'toggle' },
  pairsInUse: {
    label: 'Lane Pairs in Use',
    short: 'Lane Pairs',
    type: 'select',
    options: [{ value: '1', label: '1 Pair' }, { value: '2', label: '2 Pairs' }]
  },
  highlightStrikesSpares: { label: 'Highlight Strikes & Spares', short: 'Mark Colors', type: 'toggle' },
  strikeColor: { label: 'Strike Color', short: 'Strike Color', type: 'color' },
  spareColor: { label: 'Spare Color', short: 'Spare Color', type: 'color' },
  keepHighlightAfterScore: { label: 'Keep Highlight After Score', short: 'Keep Highlight', type: 'toggle' },

  /* --------------------------------- ticker --------------------------------- */
  tickerBackgroundColor: { label: 'Ticker Background', short: 'Ticker Background', type: 'color' },
  tickerTextColor: { label: 'Ticker Text Color', short: 'Ticker Text', type: 'color' },
  tickerHeight: { label: 'Ticker Height (0 = Default)', short: 'Ticker Height', type: 'number', min: 0, max: 60, step: 1 },
  tickerFontSize: { label: 'Ticker Text Size (0 = Default)', short: 'Ticker Text Size', type: 'number', min: 0, max: 20, step: 1 },
  tickerSpeed: { label: 'Scroll Speed', short: 'Scroll Speed', type: 'number', min: 10, max: 150, step: 5 },
  tickerBold: { label: 'Ticker Bold', short: 'Ticker Bold', type: 'toggle' },
  lockTickerToBottom: { label: 'Lock Ticker Under the Broadcast', short: 'Lock Ticker', type: 'toggle' },
  showWinProbability: { label: 'Win Probability Bar', short: 'Win %', type: 'toggle' },

  /* ------------------------------- stat popup ------------------------------- */
  statPopupBackgroundColor: { label: 'Popup Background', short: 'Popup Background', type: 'color' },
  statPopupTextColor: { label: 'Popup Text Color', short: 'Popup Text', type: 'color' },
  statPopupFontFamily: { label: 'Popup Font', short: 'Popup Font', type: 'select', options: FONTS },
  statPopupDirection: { label: 'Slide Direction', short: 'Slide Direction', type: 'select', options: SLIDES },
  statPopupAlignment: { label: 'Text Alignment', short: 'Popup Align', type: 'select', options: ALIGN },
  statPopupDuration: { label: 'Time a Stat Shows For', short: 'Popup Time', type: 'number', min: 1, max: 20, step: 1 },
  lockPopupToBottom: { label: 'Lock Popup Under the Broadcast', short: 'Lock Popup', type: 'toggle' },
  statOnTicker: { label: 'Show Stats on the Ticker', short: 'Stats on Ticker', type: 'toggle' },
  autoStatEnabled: { label: 'Auto-Show the Best Stat', short: 'Auto Stats', type: 'toggle' },
  totalsAutoPlay: { label: 'Auto-Show Tally Stats', short: 'Auto Tally Stats', type: 'toggle' },

  /* ------------------------------ introductions ------------------------------ */
  introAlignment: { label: 'Introduction Alignment', short: 'Intro Align', type: 'select', options: ALIGN },
  introDirection: {
    label: 'Introduction Animation',
    short: 'Intro Animation',
    type: 'select',
    options: [{ value: 'wipe', label: 'Wipe' }, ...SLIDES.map((s) => ({ value: s.value, label: `Slide ${s.label}` }))]
  },
  introOnTicker: { label: 'Show Introductions on the Ticker', short: 'Intro on Ticker', type: 'toggle' },

  /* -------------------------------- animation -------------------------------- */
  gameCompleteAnimation: {
    label: 'When a Game is Finished',
    short: 'Game Finish',
    type: 'select',
    options: [{ value: 'none', label: 'Off' }, { value: 'erase', label: 'Erase & Reveal' }]
  },
  gameCompleteDelay: { label: 'Wait Before Playing', short: 'Finish Delay', type: 'number', min: 0, max: 10, step: 1 },
  scoreEntryAnimation: {
    label: 'When a Score is Filled In',
    short: 'Score Entry',
    type: 'select',
    options: [
      { value: 'none', label: 'Off' },
      { value: 'fade', label: 'Fade In' },
      { value: 'pop', label: 'Pop Up' },
      { value: 'fall', label: 'Fade and Fall In' }
    ]
  }
};

// The settings panel hands every pin button what it needs through this
export const PinContext = React.createContext(null);

export const isPinnable = (key) => Boolean(PINNABLE_SETTINGS[key]);
