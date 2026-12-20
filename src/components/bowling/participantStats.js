// Every stat a bowler or team can be shown: the plain numbers, plus how they stack up
// against whoever they are matched against.
import { getStatButtons, getStatMessage } from './StatsCalculator';
import { framesLevel, hdcpMadeUp } from './matchModel';
import { randomStatMessage } from './statCatalog';

const plural = (count, singular, many) => (count === 1 ? singular : many);

export function getComparisonStats(participant) {
  const opponent = participant.opponent;
  if (!opponent) return [];

  const mine = participant.stats;
  const theirs = opponent.stats;
  const stats = [
    {
      type: 'cmp_dropped_pins',
      label: 'Pins Dropped vs Opponent',
      value: `${mine.pinsDropped} v ${theirs.pinsDropped}`
    },
    { type: 'cmp_marks', label: 'Marks vs Opponent', value: `${mine.marks} v ${theirs.marks}` }
  ];

  if (mine.strikes > 0 || theirs.strikes > 0) {
    stats.push({ type: 'cmp_strikes', label: 'Strikes vs Opponent', value: `${mine.strikes} v ${theirs.strikes}` });
  }
  if (mine.spares > 0 || theirs.spares > 0) {
    stats.push({ type: 'cmp_spares', label: 'Spares vs Opponent', value: `${mine.spares} v ${theirs.spares}` });
  }
  if (mine.spareCounts.length > 0 && theirs.spareCounts.length > 0) {
    stats.push({
      type: 'cmp_avg_spare_count',
      label: 'Avg Spare Count vs Opponent',
      value: `${mine.avgSpareCount} v ${theirs.avgSpareCount}`
    });
  }
  if (mine.strikeCounts.length > 0 && theirs.strikeCounts.length > 0) {
    stats.push({
      type: 'cmp_avg_strike_count',
      label: 'Avg Strike Count vs Opponent',
      value: `${mine.avgStrikeCount} v ${theirs.avgStrikeCount}`
    });
  }
  if (mine.totalFrames > 0 && theirs.totalFrames > 0) {
    stats.push({
      type: 'cmp_mark_pct',
      label: 'Mark % vs Opponent',
      value: `${participant.marksPct}% v ${opponent.marksPct}%`
    });
  }

  // A handicap only reads fairly once both sides have bowled the same number of frames
  const madeUp = framesLevel(participant, opponent) ? hdcpMadeUp(participant, opponent) : null;
  if (madeUp !== null && madeUp > 0) {
    stats.push({ type: 'hdcp_made_up', label: 'HDCP Made Up', value: `${madeUp}%` });
  }

  return stats;
}

export function getComparisonMessage(participant, statType) {
  const opponent = participant.opponent;
  if (!opponent) return null;

  const mine = participant.stats;
  const theirs = opponent.stats;
  const cushion = (opponent.handicap || 0) - (participant.handicap || 0);

  switch (statType) {
    case 'cmp_dropped_pins':
      return randomStatMessage('cmp-wood', {
        high: participant.name,
        low: opponent.name,
        other: theirs.pinsDropped,
        n: mine.pinsDropped,
        s: plural(mine.pinsDropped, '', 's')
      });

    case 'cmp_marks':
      return randomStatMessage('cmp-marks', {
        high: participant.name,
        low: opponent.name,
        other: theirs.marks,
        n: mine.marks,
        s: plural(mine.marks, '', 's')
      });

    case 'cmp_strikes':
      return randomStatMessage('cmp-strikes', {
        high: participant.name,
        low: opponent.name,
        other: theirs.strikes,
        n: mine.strikes,
        s: plural(mine.strikes, '', 's')
      });

    case 'cmp_spares':
      return randomStatMessage('cmp-spares', {
        high: participant.name,
        low: opponent.name,
        other: theirs.spares,
        n: mine.spares,
        s: plural(mine.spares, '', 's')
      });

    case 'cmp_avg_spare_count':
      return randomStatMessage('cmp-spare-avg', {
        high: participant.name,
        low: opponent.name,
        other: theirs.avgSpareCount,
        n: mine.avgSpareCount
      });

    case 'cmp_avg_strike_count':
      return randomStatMessage('cmp-strike-avg', {
        high: participant.name,
        low: opponent.name,
        other: theirs.avgStrikeCount,
        n: mine.avgStrikeCount
      });

    case 'cmp_mark_pct':
      return randomStatMessage('cmp-mark-pct', {
        high: participant.name,
        low: opponent.name,
        other: opponent.marksPct,
        n: participant.marksPct
      });

    case 'hdcp_made_up': {
      if (!framesLevel(participant, opponent)) return null;
      const madeUp = hdcpMadeUp(participant, opponent);
      if (madeUp === null) return null;
      if (madeUp >= 100) {
        return randomStatMessage('hdcp-full', { name: participant.name, opponent: opponent.name, n: cushion });
      }
      return randomStatMessage('hdcp-part', {
        name: participant.name,
        opponent: opponent.name,
        n: madeUp,
        cushion
      });
    }

    default:
      return null;
  }
}

export function getParticipantStats(participant) {
  return [...getStatButtons(participant), ...getComparisonStats(participant)];
}

export function getParticipantMessage(participant, statType) {
  if (statType === 'hdcp_made_up' || statType.startsWith('cmp_')) {
    return getComparisonMessage(participant, statType);
  }
  return getStatMessage(participant, statType);
}
