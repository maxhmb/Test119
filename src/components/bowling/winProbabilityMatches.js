import { getWinProbabilities } from './winProbabilityModel';
import { getMatches } from './upNext';
import { TEAM_LAYOUTS } from './StatsCalculator';

// First name and last initial keeps both sides of a bar inside the room they share
const shortName = (name, fallback) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return fallback;
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !/^[A-Za-z]/.test(last)) return parts.join(' ');
  return `${parts[0]} ${last[0].toUpperCase()}.`;
};

const teamLabel = (names, index) => String(names?.[index] || '').trim() || `Team #${index + 1}`;

// One segment per match on the sheet: the two sides it compares, and the chance the left
// side has of finishing in front. Team formats compare teams, everything else bowlers
export function getWinProbabilityMatches({ games, matchFormat, teamNames, teamHandicaps }) {
  const probabilities = getWinProbabilities({ games, matchFormat, teamHandicaps });
  const bowlerLabel = (index) => shortName(games[index]?.players?.[0]?.name, `Bowler ${index + 1}`);

  if (TEAM_LAYOUTS[matchFormat]) {
    const layouts = TEAM_LAYOUTS[matchFormat] || [];
    const segments = [];
    // Teams bowl in pairs - the team above on the left of the bar
    for (let teamIndex = 0; teamIndex + 1 < layouts.length; teamIndex += 2) {
      const pair = probabilities.byTeam[teamIndex];
      if (!pair) continue;
      segments.push({
        key: `team-${teamIndex}`,
        share: pair.share,
        // A team is named in full - there is no last initial to shorten it to
        mine: teamLabel(teamNames, teamIndex),
        theirs: teamLabel(teamNames, teamIndex + 1)
      });
    }
    return segments;
  }

  return getMatches(matchFormat)
    .filter((match) => match.length > 1 && probabilities.byGame[match[1]])
    .map((match) => ({
      key: `game-${match[1]}`,
      share: probabilities.byGame[match[1]].share,
      mine: bowlerLabel(match[0]),
      theirs: bowlerLabel(match[1])
    }));
}
