// One read of the match: bowlers, teams, who is matched against whom, and how far along
// the game has gone. The stat panel and the suggestions both work off this.
import { getDisplayTotal, calculateFrameScores, getFrameBalls } from './ScoreCalculator';
import { getFrameMark, getBowlerEntries, getTeamEntries, isFrameComplete, TEAM_LAYOUTS } from './StatsCalculator';
import { getHandicap } from './handicap';
import { getMatches } from './upNext';

// Team formats pair off whole teams - the left column against the right
const TEAM_PAIRS = {
  '2v2': [[0, 1]],
  '2v2v2v2': [[0, 1], [2, 3]],
  '3v3': [[0, 1]],
  '4v4': [[0, 1]]
};

const marksPct = (stats) =>
  stats.totalFrames > 0 ? Math.round((stats.marks / stats.totalFrames) * 100) : 0;

// A stat only ever reads a bowler's first name
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || name;

// The mark of the most recently finished frame, and which frame that was - a frame still
// being bowled is not a mark yet
function lastMark(frames = []) {
  for (let i = Math.min(frames.length, 10) - 1; i >= 0; i--) {
    const frame = frames[i] || [];
    if (!isFrameComplete(frame)) continue;
    return { mark: getFrameMark(frame), frameNumber: i + 1 };
  }
  return { mark: null, frameNumber: 0 };
}

const isFinished = (frames = []) => {
  const scores = calculateFrameScores(frames);
  return scores.length === 10 && scores.every((score) => score !== null && score !== undefined);
};

// How much of the other side's handicap a participant has already wiped out. Two teams
// with 50 and 0 pins of handicap, raw 250 to 300, is 100% of it made up.
export function hdcpMadeUp(me, against) {
  const cushion = (against.handicap || 0) - (me.handicap || 0);
  if (cushion <= 0) return null;
  const madeUp = Math.round((((me.score || 0) - (against.score || 0)) / cushion) * 100);
  // Once the whole handicap is wiped out it is 100% - anything more is simply a lead
  return Math.min(100, madeUp);
}

// Two sides can only be compared once they have bowled the same number of frames
export function framesLevel(a, b) {
  return Boolean(a && b) && a.framesEntered > 0 && a.framesEntered === b.framesEntered;
}

export function buildMatchModel({ games = [], matchFormat, teamNames = [], teamHandicaps = [] }) {
  const teamMode = Boolean(TEAM_LAYOUTS[matchFormat]);
  // Who bowls whom - the head-to-head pairings, or the team pairings for a team format
  const soloPairs = teamMode ? [] : getMatches(matchFormat);
  const teamPairs = teamMode ? (TEAM_PAIRS[matchFormat] || []) : [];
  const teamEntries = teamMode
    ? getTeamEntries(games, matchFormat, teamNames, teamHandicaps, teamPairs)
    : [];

  // In a team format every bowler on one side is bowling everyone on the other side
  const bowlerPairs = teamMode
    ? teamPairs.flatMap(([a, b]) => {
        const left = TEAM_LAYOUTS[matchFormat][a] || [];
        const right = TEAM_LAYOUTS[matchFormat][b] || [];
        return left.flatMap((gameIndex) => right.map((rival) => [gameIndex, rival]));
      })
    : soloPairs;

  const bowlers = getBowlerEntries(games, bowlerPairs).map((entry) => {
    const [gameIndex, playerIndex] = entry.key.split('-').slice(1).map(Number);
    const player = games[gameIndex]?.players?.[playerIndex] || {};
    const frames = player.frames || [];
    const last = lastMark(frames);

    return {
      ...entry,
      // Every stat reads the first name only; the sheet keeps the full one
      name: firstName(entry.name),
      fullName: entry.name,
      isTeam: false,
      gameIndex,
      playerIndex,
      frames,
      score: getDisplayTotal(frames),
      handicap: getHandicap(player),
      framesEntered: entry.stats.totalFrames,
      // Every ball on the sheet, so a stat can be read out mid-frame
      ballsBowled: frames.reduce((sum, frame) => sum + getFrameBalls(frame || []).length, 0),
      marksPct: marksPct(entry.stats),
      lastMark: last.mark,
      lastFrameNumber: last.frameNumber,
      finished: isFinished(frames)
    };
  });

  const teams = teamEntries.map((entry, teamIndex) => {
    const players = (TEAM_LAYOUTS[matchFormat][teamIndex] || [])
      .map((gameIndex) => bowlers.find((bowler) => bowler.gameIndex === gameIndex))
      .filter(Boolean);

    return {
      ...entry,
      fullName: entry.name,
      isTeam: true,
      teamIndex,
      players,
      score: players.reduce((sum, player) => sum + player.score, 0),
      handicap: parseInt(teamHandicaps[teamIndex], 10) || 0,
      // A team is through a frame only once every one of its bowlers is - the slowest
      // bowler sets the pace, so two teams are level only when both are all the way through
      framesEntered: players.length
        ? players.reduce((min, player) => Math.min(min, player.framesEntered), 10)
        : 0,
      marksPct: marksPct(entry.stats),
      finished: players.length > 0 && players.every((player) => player.finished)
    };
  });

  const pairs = (teamMode
    ? teamPairs.map(([a, b]) => [teams[a], teams[b]])
    : soloPairs.map(([a, b]) => [
        bowlers.find((bowler) => bowler.gameIndex === a),
        bowlers.find((bowler) => bowler.gameIndex === b)
      ])
  ).filter(([a, b]) => a && b);

  const opponentOf = new Map();
  pairs.forEach(([a, b]) => {
    opponentOf.set(a.key, b);
    opponentOf.set(b.key, a);
  });

  const withTotals = (participant) => ({
    ...participant,
    adjusted: participant.score + (participant.handicap || 0)
  });

  const snapshot = (participant) => ({
    key: participant.key,
    name: participant.name,
    isTeam: participant.isTeam,
    stats: participant.stats,
    score: participant.score,
    handicap: participant.handicap || 0,
    adjusted: participant.score + (participant.handicap || 0),
    marksPct: participant.marksPct,
    framesEntered: participant.framesEntered,
    finished: participant.finished
  });

  const participants = [...bowlers, ...teams].map((participant) => ({
    ...withTotals(participant),
    opponent: opponentOf.has(participant.key) ? snapshot(opponentOf.get(participant.key)) : null
  }));

  const byKey = new Map(participants.map((participant) => [participant.key, participant]));
  const resolvedPairs = pairs.map(([a, b]) => [byKey.get(a.key), byKey.get(b.key)]);

  const leaders = resolvedPairs.map(([a, b]) => {
    if (!a || !b || a.adjusted === b.adjusted) return null;
    return a.adjusted > b.adjusted ? a : b;
  });

  return {
    format: matchFormat,
    teamMode,
    bowlers: bowlers.map((bowler) => byKey.get(bowler.key)),
    teams: teams.map((team) => byKey.get(team.key)),
    participants,
    pairs: resolvedPairs,
    leaders,
    progress: bowlers.reduce((sum, bowler) => sum + bowler.framesEntered, 0),
    balls: bowlers.reduce((sum, bowler) => sum + bowler.ballsBowled, 0),
    frameInPlay: Math.min(10, bowlers.reduce((max, bowler) => Math.max(max, bowler.framesEntered), 0)),
    complete: bowlers.length > 0 && bowlers.every((bowler) => bowler.finished)
  };
}
