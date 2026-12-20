// What makes each stat pop up, and where it sits in the queue - read by the wording editor so
// every stat can be looked up rather than guessed at. Kept beside the catalog, one entry per
// stat id, worded the way a scorekeeper would say it.
export const STAT_INFO = {
  /* ---------------------------------- result ---------------------------------- */
  'result-win': {
    trigger: 'The last bowler of a match finishes and one side is ahead.',
    priority: 'Top of the results - only the 200 stat goes higher.'
  },
  'result-tie': {
    trigger: 'The last bowler of a match finishes and the scores are level.',
    priority: 'Top of the results - only the 200 stat goes higher.'
  },

  /* ------------------------------ lead & handicap ------------------------------ */
  'lead-taken': {
    trigger: 'The lead changes hands at the end of a frame, frame 5 or later, with neither side owed bonus pins.',
    priority: 'Above every streak and comparison; below win conditions, results and 200. Never in team formats.'
  },
  'hdcp-full': {
    trigger: "A side wipes out the other side's whole handicap cushion, with both sides level on frames.",
    priority: 'Above every mark streak and everything below it; below lead changes, doubles and better, win conditions, results and 200. Said once, then handicap talk ends.'
  },
  'hdcp-part': {
    trigger: 'At least 20% of the handicap cushion is made up, with both sides level on frames.',
    priority: 'Just below the wiped-out handicap; above first marks and the counts.'
  },

  /* --------------------------------- streaks --------------------------------- */
  'strike-double': {
    trigger: 'Two strikes in a row.',
    priority: 'Below a mark streak of the same length; above spare streaks and everything lower.'
  },
  'strike-turkey': {
    trigger: 'Three strikes in a row.',
    priority: 'Below a mark streak of the same length; above spare streaks and everything lower.'
  },
  'strike-bagger': {
    trigger: 'Four or more strikes in a row.',
    priority: 'Below a mark streak of the same length; above spare streaks and everything lower.'
  },
  'spare-streak': {
    trigger: 'Two or more spares in a row that is not already a 3-frame mark streak.',
    priority: 'Below mark streaks and strike streaks; above team sweeps, wood and the counts.'
  },
  'mark-streak': {
    trigger: 'Three or more frames in a row with a mark.',
    priority: 'Above strike streaks and spare streaks; below the wiped-out handicap, the all-mark and all-wood game, the team sweep and doubles or better.'
  },
  'open-streak': {
    trigger: 'Three or more frames in a row without a mark.',
    priority: 'Above the counts and the mark percentage only; below a team 6 box, streaks, comparisons and win conditions.'
  },
  'first-strike': {
    trigger: "A bowler's first strike of the game.",
    priority: 'Above a first spare and the counts; below streaks and comparisons.'
  },
  'first-strike-game': {
    trigger: 'The first strike of the whole match.',
    priority: "Above a bowler's own first mark; below streaks and comparisons."
  },
  'first-spare': {
    trigger: "A bowler's first spare of the game.",
    priority: 'Above the counts; below a first strike and everything bigger.'
  },
  'first-spare-game': {
    trigger: 'The first spare of the whole match.',
    priority: "Above a bowler's own first mark; below streaks and comparisons."
  },
  'all-wood': {
    trigger: 'No pins dropped yet: ten boxes bowled, past the 4th frame, said off a mark.',
    priority: 'Level with the all-mark game - above every mark streak and comparison; below doubles or better, the wiped-out handicap, win conditions and results. Said once.'
  },
  'lost-wood': {
    trigger: 'The first frame with wood down, in frame 5 or later.',
    priority: 'Level with the biggest streaks; above team sweeps, wood counts and first marks.'
  },
  'all-mark': {
    trigger: 'Every frame so far marked, 4+ frames bowled, said off a mark.',
    priority: 'Level with the all-wood game - above every mark streak; below doubles or better, the wiped-out handicap, win conditions and results. Said once.'
  },
  'carry-team': {
    trigger: 'In a 3+ bowler team, one bowler has 3+ marks and more than every teammate added together.',
    priority: 'Above comparisons and counts; below streaks and first marks.'
  },

  /* ------------------------------- tenth frame ------------------------------- */
  'tenth-strike-alive': {
    trigger: "10th frame, opponent's sheet closed: a strike is needed and it is not enough on its own, and missing it loses the match.",
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-spare-alive': {
    trigger: "10th frame, opponent's sheet closed: the first ball is down, a spare plus more pins wins it, and missing the spare loses the match.",
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-strike-win': {
    trigger: '10th frame, last ball, fresh rack: a strike wins it.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-ball-win': {
    trigger: '10th frame, last ball: that ball can win it on its own.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-ball-mark': {
    trigger: '10th frame: these pins now plus a mark behind them win it.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-ball-alive': {
    trigger: '10th frame: these pins on this ball are what keeps the win possible - a mark alone does not bring it.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-ball-tie': {
    trigger: '10th frame: the match is out of reach and only a tie can still be saved.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-pins': {
    trigger: '10th frame: nothing needs to happen on this ball, the pins still owed are all that is left.',
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-shots': {
    trigger: "10th frame: a strike or a spare alone is not enough, and the shots that win it are named - including the spare and the pins behind it.",
    priority: 'A live win condition - above streaks, comparisons and counts; below results and 200.'
  },
  'tenth-won': {
    trigger: '10th frame: the pins needed are on the sheet, so the win is secured.',
    priority: 'Above every streak and comparison; below results, 200 and the final total.'
  },
  'pins-to-win': {
    trigger: "Bowling last: the opponent's sheet is closed and the bowler steps up needing pins to win.",
    priority: 'A win condition - above every streak, comparison and count. In team formats it is said for the team.'
  },
  'pins-to-tie': {
    trigger: 'Bowling last: the win is out of reach and only the tie can still be saved, said in the shots that level the match.',
    priority: 'A win condition - above every streak, comparison and count.'
  },
  'shutout-pins': {
    trigger: 'Bowling first: the frame can put the game out of reach (a spare and 9 or less), said as the bowler steps up.',
    priority: 'A win condition in a head-to-head - above every streak, comparison and count. In team formats it is said for the team.'
  },
  'shutout-complete': {
    trigger: 'Shown in the stats drawer once the win is already secured.',
    priority: 'Manual only - never breaks into the broadcast.'
  },

  /* ------------------------------- comparisons ------------------------------- */
  'cmp-marks': {
    trigger: 'A gap of 2 marks per bowler (2 in 1v1, 4 in 2v2, 8 in 4v4), off the side in front just marking.',
    priority: 'Above the counts; below streaks, win conditions and results.'
  },
  'cmp-strikes': {
    trigger: 'A gap of 2 strikes per bowler, off the side in front just striking.',
    priority: 'Above the counts; below streaks, win conditions and results.'
  },
  'cmp-spares': {
    trigger: 'A gap of 2 spares per bowler, off the side in front just converting one.',
    priority: 'Above the counts; below streaks, win conditions and results.'
  },
  'cmp-wood': {
    trigger: 'A gap of 7 pins dropped per bowler (6 in the first two frames), off a frame that dropped wood.',
    priority: 'Above the counts; below streaks, win conditions and results.'
  },
  'cmp-mark-pct': {
    trigger: 'The side marking a higher share of its frames is behind on scratch pins (handicap ignored), said off a mark from that side.',
    priority: 'The highest of the comparisons - above every other comparison; below streaks, win conditions and results.'
  },
  'cmp-spare-avg': {
    trigger: "Two pins or more between the sides' average after a spare.",
    priority: 'Manual only - never breaks into the broadcast.'
  },
  'cmp-strike-avg': {
    trigger: "Two pins or more between the sides' average after a strike.",
    priority: 'Manual only - never breaks into the broadcast.'
  },
  'recent-marks': {
    trigger: 'Team formats: a side leads the last 2-4 frames by a mark a frame (widest window wins) and one of its bowlers just marked.',
    priority: 'Above open streaks and the counts; below streaks and win conditions. Comes back once the gap grows by 2.'
  },
  'team-mark-frame': {
    trigger: '3v3 or 4v4: every bowler on one side marked the same frame.',
    priority: 'Above every mark streak; below doubles or better, the wiped-out handicap, win conditions and results.'
  },

  /* ---------------------------------- totals ---------------------------------- */
  'strikes-count': {
    trigger: '2+ strikes, said off the bowler who just struck.',
    priority: 'The top of the counts - below every streak, comparison and win condition. Switched off with Auto-Show Tally Stats.'
  },
  'spares-count': {
    trigger: '2+ spares, said off the bowler who just converted one.',
    priority: 'Below the strike count and everything bigger. Switched off with Auto-Show Tally Stats.'
  },
  'marks-count': {
    trigger: '2+ marks, said off the bowler who just marked.',
    priority: 'The lowest of the auto counts - below the strike and spare counts. Switched off with Auto-Show Tally Stats.'
  },
  'open-count': {
    trigger: 'Any open frame.',
    priority: 'Manual only - never breaks into the broadcast.'
  },
  'avg-spare': {
    trigger: 'Average pins put on the board after a spare.',
    priority: 'Manual only - never breaks into the broadcast.'
  },
  'avg-strike': {
    trigger: 'Average pins put on the board after a strike.',
    priority: 'Manual only - never breaks into the broadcast.'
  },
  'wood-count': {
    trigger: 'A bowler: 5+ pins dropped, off a frame that dropped wood. A team: a bowler just bowled a 6 box or worse (4+ pins in one frame).',
    priority: "A team's 6 box outranks open streaks, comparisons and counts. A bowler's own wood sits at the bottom, above only the averages."
  },
  'wood-count-team': {
    trigger: "A team's wood, read with the bowler behind it - the bowler whose frame just dropped four pins or more, or the one carrying the most of it.",
    priority: "Same moment and weight as a team's wood count: above open streaks, comparisons and counts."
  },
  'crossed-200': {
    trigger: 'The scratch total passes 200 on that ball.',
    priority: 'The highest of all - above results and win conditions.'
  },
  'final-total': {
    trigger: 'A bowler finishes with 200+ and is not the last one to finish.',
    priority: 'Right below the match result; above everything else.'
  },
  'all-wood-potential': {
    trigger: '4+ frames bowled with no pins dropped.',
    priority: 'Manual only - never breaks into the broadcast.'
  }
};

export function statInfo(id) {
  return STAT_INFO[id] || null;
}
