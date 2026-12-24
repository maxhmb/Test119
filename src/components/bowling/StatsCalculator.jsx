// Calculate bowling statistics from game data
import { calculateFrameScores, getDisplayTotal, getTotalScore, parseRoll, getFrameBalls } from './ScoreCalculator';
import { getHandicap } from './handicap';
import { randomStatMessage, ordinal } from './statCatalog';
import { pinsStillNeeded, freshRackNext, markAndPins } from './winNeeds';
import { isTenPin } from './gameRules';

// Which games make up each team, per match format
export const TEAM_LAYOUTS = {
  '2v2': [[0, 1], [2, 3]],
  '2v2v2v2': [[0, 1], [2, 3], [4, 5], [6, 7]],
  '3v3': [[0, 1, 2], [3, 4, 5]],
  '4v4': [[0, 1, 2, 3], [4, 5, 6, 7]],
};

function isEmptyRoll(roll) {
  return roll === undefined || roll === '';
}

function average(values) {
  if (!values || values.length === 0) return 0;
  // Two decimals at most - a whole number stays a whole number
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
}

// Stats only ever read a bowler's first name
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || name;

/* ------------------------------ frame helpers ------------------------------ */

export function getFrameMark(frame = []) {
  const [b1, b2, b3] = frame;
  if (b1 === 'X' || b1 === 10) return 'strike';

  // A spare is a slash - that is the only way one is ever written on the sheet
  if (frame.some((roll) => roll === '/')) return 'spare';

  // Without a slash, only a running count of exactly 10 after the first two balls, with
  // nothing left to bowl, is a spare. A filled third box means the frame went to three
  // balls, which is never a spare however the numbers add up.
  if (!isEmptyRoll(b1) && !isEmptyRoll(b2) && isEmptyRoll(b3) && parseRoll(b2) === 10) return 'spare';

  return 'open';
}

// Pins knocked down in a frame (null while the frame is still incomplete)
export function getFramePins(frame = []) {
  const [b1, b2, b3] = frame;

  if (isEmptyRoll(b1) && isEmptyRoll(b2) && isEmptyRoll(b3)) return null;
  if (b1 === 'X' || b1 === 10) return 10;
  // A spare is ten pins on the first two balls, however the boxes were filled in
  if (frame.some((roll) => roll === '/')) return 10;

  const balls = getFrameBalls(frame);
  if (balls.length === 0) return null;

  if (balls.length >= 2 && balls[0] + balls[1] === 10) return 10;

  // The last filled box holds the frame total. In ten-pin an open frame is complete on its
  // second ball, with no third box to wait for
  if (isEmptyRoll(b3)) {
    return isTenPin() && balls.length >= 2 ? balls.reduce((sum, ball) => sum + ball, 0) : null;
  }
  return balls.reduce((sum, ball) => sum + ball, 0);
}

// A frame only counts once it is fully bowled - half a frame is still being played and
// must never move a stat or a total
export function isFrameComplete(frame = []) {
  return getFramePins(frame) !== null;
}

// Wood left standing across the game - a mark or an all-ten frame loses none
function getPinsDropped(frames = []) {
  let total = 0;
  for (let i = 0; i < Math.min(frames.length, 10); i++) {
    const pins = getFramePins(frames[i]);
    if (pins === null) continue;
    total += Math.max(0, 10 - pins);
  }
  return total;
}

// Values of the next `count` balls bowled after a frame
function getNextBalls(frames, fromIndex, count) {
  const balls = [];
  for (let i = fromIndex; i < Math.min(frames.length, 10) && balls.length < count; i++) {
    const frame = frames[i] || [];

    getFrameBalls(frame).forEach((ball) => {
      if (balls.length < count) balls.push(ball);
    });
  }
  return balls;
}

/* ---------------------------- what is still on the table ---------------------------- */

// A set of balls as the boxes the sheet reads: a strike on the first ball stands alone,
// everything else is the running pin count
function ballsToBoxes(balls = []) {
  let running = 0;
  return balls.map((ball) => {
    // Ten on a fresh rack stands alone, and the next ball starts the rack over
    if (running === 0 && ball === 10) return 'X';
    running += ball;
    return running;
  });
}

// The most a frame before the last can still be filled in with
function padFrame(balls = []) {
  const out = balls.slice(0, 3);
  if (out.length === 0) return [10];
  if (out[0] === 10) return [10];
  if (out.length === 1) return [out[0], 10 - out[0]];
  if (out[0] + out[1] === 10) return out.slice(0, 2);
  // A ten-pin frame has no ball after its second
  if (isTenPin()) return out.slice(0, 2);
  if (out.length === 2) return [...out, Math.max(0, 10 - out[0] - out[1])];
  return out;
}

// The most the last frame can still be filled in with - a strike or a spare leaves bonus
// balls, a plain count only leaves what is still standing in that rack
function padTenth(balls = []) {
  const out = balls.slice(0, 3);
  if (out.length === 0) return [10, 10, 10];
  // A strike puts up a fresh rack for the two bonus balls, so only a strike on the next one
  // leaves a full rack standing - a count leaves exactly the pins it did not knock down
  if (out[0] === 10) {
    if (out.length === 1) return [10, 10, 10];
    if (out[1] === 10) return [10, 10, 10];
    return [10, out[1], Math.max(0, 10 - out[1])];
  }
  // A spare puts up a fresh rack for the one ball behind it
  if (out.length > 1 && out[0] + out[1] === 10) {
    while (out.length < 3) out.push(10);
    return out;
  }
  if (out.length === 1) return [out[0], 10 - out[0], 10];
  // An open ten-pin tenth is finished on its second ball
  if (out.length === 2) {
    return isTenPin() ? out : [...out, Math.max(0, 10 - out[0] - out[1])];
  }
  return out;
}

// The most a bowler can still finish on: every ball still to be bowled is a strike, and a
// marked frame still gets the bonus it is owed. Balls can be tried out in the last frame,
// which is how a target is read ball by ball.
export function maxFinalScore(player, extraBalls = []) {
  if (extraBalls.length === 0 && !hasFramesEntered(player)) return 0;

  const frames = (player.frames || []).slice(0, 10).map((frame) => [...(frame || [])]);
  while (frames.length < 10) frames.push([]);

  if (extraBalls.length > 0) {
    frames[9] = ballsToBoxes([...getFrameBalls(frames[9] || []), ...extraBalls]);
  }

  for (let i = 0; i < 10; i++) {
    const balls = getFrameBalls(frames[i] || []);
    // The tenth carries its own bonus balls, so it is only done once those are in - a strike
    // on its first ball is not the end of the frame. An open ten-pin tenth is done on its second
    const marked = balls[0] === 10 || (balls.length >= 2 && balls[0] + balls[1] === 10);
    const done = i === 9
      ? balls.length >= 3 || (isTenPin() && balls.length >= 2 && !marked)
      : isFrameComplete(frames[i] || []);
    frames[i] = done
      ? ballsToBoxes(balls)
      : ballsToBoxes(i === 9 ? padTenth(balls) : padFrame(balls));
  }

  return getTotalScore(calculateFrameScores(frames));
}

function hasFramesEntered(player) {
  return (player.frames || []).some(f => f && f.some(r => r !== undefined && r !== ''));
}

// A game in the books has nothing left to bowl for
function isGameFinished(frames = []) {
  const scores = calculateFrameScores(frames);
  return scores.length === 10 && scores.every((score) => score !== null && score !== undefined);
}

/* ------------------------------ player stats ------------------------------ */

function createEmptyStats() {
  return {
    strikes: 0,
    spares: 0,
    marks: 0,
    openFrames: 0,
    totalFrames: 0,
    framesChecked: 0,
    spareCounts: [],
    strikeCounts: [],
    avgSpareCount: 0,
    avgStrikeCount: 0,
    currentOpenStreak: 0,
    maxOpenStreak: 0,
    currentMarkStreak: 0,
    maxMarkStreak: 0,
    currentStrikeStreak: 0,
    maxStrikeStreak: 0,
    currentSpareStreak: 0,
    maxSpareStreak: 0,
    potentialAllWood: true,
    pinsDropped: 0,
  };
}

// One mark onto the running totals and the streaks
function applyMark(stats, mark) {
  if (mark === 'strike') {
    stats.strikes++;
    stats.currentMarkStreak++;
    stats.currentStrikeStreak++;
    stats.currentOpenStreak = 0;
    stats.currentSpareStreak = 0;
  } else if (mark === 'spare') {
    stats.spares++;
    stats.currentMarkStreak++;
    stats.currentStrikeStreak = 0;
    stats.currentOpenStreak = 0;
    stats.currentSpareStreak++;
  } else {
    stats.openFrames++;
    stats.currentOpenStreak++;
    stats.currentMarkStreak = 0;
    stats.currentStrikeStreak = 0;
    stats.currentSpareStreak = 0;
  }

  if (stats.currentOpenStreak > stats.maxOpenStreak) stats.maxOpenStreak = stats.currentOpenStreak;
  if (stats.currentMarkStreak > stats.maxMarkStreak) stats.maxMarkStreak = stats.currentMarkStreak;
  if (stats.currentStrikeStreak > stats.maxStrikeStreak) stats.maxStrikeStreak = stats.currentStrikeStreak;
  if (stats.currentSpareStreak > stats.maxSpareStreak) stats.maxSpareStreak = stats.currentSpareStreak;
}

// The marks the last frame holds, in the order they were made - three strikes in it are
// three strikes, not one. A fresh rack only ever starts after a strike or a spare, so two
// balls that leave wood standing are still the same rack on the third ball: clearing it there
// is a plain ten, never a strike
function tenthFrameMarks(balls = []) {
  const marks = [];
  let pins = 0;
  let inRack = 0;

  balls.forEach((ball) => {
    // Ten on a fresh rack is a strike, however deep into the frame it comes
    if (inRack === 0 && ball === 10) {
      marks.push('strike');
      return;
    }

    pins += ball;
    inRack++;
    if (inRack === 2 && pins === 10) {
      marks.push('spare');
      pins = 0;
      inRack = 0;
    }
  });

  return marks;
}

// The marks one frame holds - the tenth can hold several, every other frame at most one
export function getFrameMarkCount(frame = [], frameIndex = 0) {
  if (!isFrameComplete(frame)) return 0;
  if (frameIndex === 9) return tenthFrameMarks(getFrameBalls(frame)).length;
  return getFrameMark(frame) === 'open' ? 0 : 1;
}

export function calculatePlayerStats(player) {
  const frames = player.frames || [];
  const stats = createEmptyStats();

  for (let i = 0; i < Math.min(frames.length, 10); i++) {
    const frame = frames[i] || [];
    if (!isFrameComplete(frame)) continue;

    stats.totalFrames++;
    stats.framesChecked++;

    // The last frame can hold several marks - every one of them counts
    if (i === 9) {
      const marks = tenthFrameMarks(getFrameBalls(frame));

      if (marks.length === 0) {
        applyMark(stats, 'open');
        const pins = getFramePins(frame);
        if (pins !== null && pins !== 10) stats.potentialAllWood = false;
        continue;
      }

      marks.forEach((mark) => applyMark(stats, mark));
      continue;
    }

    const mark = getFrameMark(frame);
    applyMark(stats, mark);

    if (mark === 'strike') {
      // Strike count = pins of the two balls bowled after the strike
      const next = getNextBalls(frames, i + 1, 2);
      if (next.length === 2) stats.strikeCounts.push(next[0] + next[1]);
    } else if (mark === 'spare') {
      // Spare count = pins of the ball bowled after the spare
      const next = getNextBalls(frames, i + 1, 1);
      if (next.length === 1) stats.spareCounts.push(next[0]);
    } else {
      const pins = getFramePins(frame);
      if (pins !== null && pins !== 10) stats.potentialAllWood = false;
    }
  }

  stats.marks = stats.strikes + stats.spares;
  stats.pinsDropped = getPinsDropped(frames);
  stats.avgSpareCount = average(stats.spareCounts);
  stats.avgStrikeCount = average(stats.strikeCounts);

  return stats;
}

/* ------------------------------- team stats ------------------------------- */

export function calculateTeamStats(players = [], playerStats = null) {
  const team = createEmptyStats();

  players.forEach((player, index) => {
    const stats = playerStats?.[index] || calculatePlayerStats(player);

    team.strikes += stats.strikes;
    team.spares += stats.spares;
    team.openFrames += stats.openFrames;
    team.totalFrames += stats.totalFrames;
    team.framesChecked += stats.framesChecked;
    team.pinsDropped += stats.pinsDropped;
    team.spareCounts.push(...stats.spareCounts);
    team.strikeCounts.push(...stats.strikeCounts);
    team.potentialAllWood = team.potentialAllWood && stats.potentialAllWood;
  });

  team.marks = team.strikes + team.spares;
  team.avgSpareCount = average(team.spareCounts);
  team.avgStrikeCount = average(team.strikeCounts);

  return team;
}

/* --------------------------- selectable entries --------------------------- */

// Whether the bowler is through with a frame - a strike or a spare ends one at once, an
// open frame on its last ball. The tenth carries its own bonus balls, so it is only through
// once those are in.
function frameBowledOut(frame = [], index = 0) {
  const balls = getFrameBalls(frame);
  if (balls.length === 0) return true;
  if (index === 9) {
    if (balls.length >= 3) return true;
    // A ten-pin tenth with no mark in it is through after two balls
    const marked = balls[0] === 10 || (balls.length >= 2 && balls[0] + balls[1] === 10);
    return isTenPin() && balls.length >= 2 && !marked;
  }
  if (balls[0] === 10) return true;
  if (balls.length >= 2 && balls[0] + balls[1] === 10) return true;
  // A ten-pin frame has only two balls to give, so its second is the last
  return balls.length >= (isTenPin() ? 2 : 3);
}

// The total a bowler had when the frame they are bowling began - everything thrown in that
// frame is cleared from a copy of the sheet, so its own pins and the bonus they unlock are
// gone and only the frame's opening ask is left
function totalAtFrameStart(frames = []) {
  const copy = frames.map((frame) => [...(frame || [])]);

  let inPlay = -1;
  for (let i = Math.min(copy.length, 10) - 1; i >= 0; i--) {
    if (copy[i].every(isEmptyRoll)) continue;
    inPlay = i;
    break;
  }

  // Between frames - the next one has not been started, so the total stands as it is
  if (inPlay === -1 || frameBowledOut(copy[inPlay], inPlay)) return getDisplayTotal(copy);

  for (let i = inPlay; i < copy.length; i++) copy[i] = [];
  return getDisplayTotal(copy);
}

function getBowlerShutout(games, gameIndex, playerIndex, rivalGames = null) {
  const player = games[gameIndex]?.players?.[playerIndex];
  if (!player || !hasFramesEntered(player)) return null;

  // Nothing left to bowl for once this game is in the books - the need belongs to whoever
  // is still on the lanes
  if (isGameFinished(player.frames || [])) return null;

  let highestOpponentMax = 0;
  let opponentName = null;
  let opponentFinished = false;

  // Only the bowler they are actually bowling against - every other match on the sheet is
  // none of their business
  const rivals = rivalGames || games.map((_, index) => index).filter((index) => index !== gameIndex);

  rivals.forEach((gi) => {
    (games[gi]?.players || []).forEach((p) => {
      if (!hasFramesEntered(p)) return;

      const oppMax = maxFinalScore(p) + getHandicap(p);
      if (oppMax > highestOpponentMax) {
        highestOpponentMax = oppMax;
        opponentName = firstName(p.name) || 'Bowler';
        opponentFinished = isGameFinished(p.frames || []);
      }
    });
  });

  if (!opponentName) return null;

  // The target is one more than the most the opponent can finish on - their closed total
  // once their sheet is done. The pins are the least the bowler can still bring to it, so
  // a bonus ball already owed is never counted twice.
  const target = highestOpponentMax + 1;
  let need = pinsStillNeeded(player, target, getHandicap(player));

  // The win can be out of reach while the tie is still on - bowling last, the frame is then
  // played for the tie, and the same reading is taken against the opponent's own total
  let tie = false;
  if (need.kind === 'impossible' && opponentFinished && highestOpponentMax > 0) {
    const level = pinsStillNeeded(player, highestOpponentMax, getHandicap(player));
    if (level.kind === 'need') {
      need = level;
      tie = true;
    }
  }

  // The ask the frame was started with - a need read part way through the frame has already
  // shrunk by the balls thrown in it, and the frame is judged on what it began with
  const frameStartPins = Math.max(
    0,
    (tie ? highestOpponentMax : target) - (totalAtFrameStart(player.frames || []) + getHandicap(player))
  );

  // The most the bowler can still bring - ten a frame, and the tenth carries three racks. A
  // shutout needing more than that is not on the table at all
  const framesLeft = 10 - (player.frames || []).slice(0, 10)
    .filter((frame, index) => getFrameBalls(frame || []).length > 0 && frameBowledOut(frame || [], index))
    .length;
  const remaining = framesLeft > 0 ? (framesLeft - 1) * 10 + 30 : 0;

  return {
    opponentName,
    opponentFinished,
    // Set when only the tie can still be saved - the call is the tie, never the win
    tie,
    kind: need.kind,
    pinsNeeded: need.pins,
    // The figure the wording names - a need said as "a mark and 8" is 18 pins, the same
    // number the call reads out and the drawer shows
    shownPins: need.kind === 'need' ? (need.shownPins ?? need.pins) : need.pins,
    frameStartPins,
    reachable: need.kind === 'need' && need.pins <= remaining,
    phrase: need.phrase,
    // Set when a mark in the ninth still has its bonus balls to come - a shutout is read
    // straight through them, a win is not
    ninthPending: !!need.ninthPending,
    // The same need said as a win: above ten pins it is the marks it takes - "a mark and 3" -
    // and only while a mark is still on offer, which a fresh rack is what gives. A mark in the
    // ninth whose bonus is still to come is asked for as the mark alone, the fill behind it
    // being nothing that can be named yet
    winPhrase: need.ninthPending
      ? 'a mark'
      : (freshRackNext(player.frames || [])
        ? markAndPins(need.phrase, need.shownPins ?? need.pins)
        : need.phrase),
    // Set when a mark alone does not bring the need - the pins on this ball keep it alive
    stayAlive: need.stayAlive,
    // Set when the pins still standing cannot bring it and the spare behind them is what keeps
    // the frame going - the spare is the call, never a count that is not on the rack
    spareAlive: need.spareAlive
  };
}

function getTeamShutout(games, layout, teamIndex, teamNames, teamHandicaps = [], rivalTeams = null) {
  const teamPlayers = (indices) => indices.map(gi => games[gi]?.players?.[0]).filter(Boolean);
  const teamHdcp = (ti) => parseInt(teamHandicaps[ti], 10) || 0;

  const myPlayers = teamPlayers(layout[teamIndex]);
  if (!myPlayers.some(hasFramesEntered)) return null;
  if (myPlayers.every((p) => isGameFinished(p.frames || []))) return null;

  const myScore = myPlayers.reduce((sum, p) => sum + getDisplayTotal(p.frames || []), 0) + teamHdcp(teamIndex);
  let highestOpponentMax = 0;
  let opponentName = null;
  let opponentFinished = false;

  // Only the team this one is matched against, never the other matches on the sheet
  const rivals = rivalTeams || layout.map((_, index) => index).filter((index) => index !== teamIndex);

  rivals.forEach((ti) => {
    const players = teamPlayers(layout[ti] || []);
    if (!players.some(hasFramesEntered)) return;

    const oppMax = players.reduce((sum, p) => sum + maxFinalScore(p), 0) + teamHdcp(ti);
    if (oppMax > highestOpponentMax) {
      highestOpponentMax = oppMax;
      opponentName = teamNames[ti] || `Team ${ti + 1}`;
      opponentFinished = players.every((p) => isGameFinished(p.frames || []));
    }
  });

  if (!opponentName) return null;

  // A team's pins are its bowlers' pins, so the shortfall is what the side still has to
  // bring between them
  const pinsNeeded = Math.max(0, highestOpponentMax + 1 - myScore);
  // What the side can still bring - a shortfall beyond it is out of reach
  const remaining = myPlayers.reduce(
    (sum, p) => sum + (maxFinalScore(p) - getDisplayTotal(p.frames || [])),
    0
  );

  return {
    opponentName,
    opponentFinished,
    kind: pinsNeeded === 0 ? 'safe' : (pinsNeeded > remaining ? 'impossible' : 'need'),
    pinsNeeded,
    phrase: `${pinsNeeded} pin${pinsNeeded === 1 ? '' : 's'}`
  };
}

export function getBowlerEntries(games = [], matchPairs = null) {
  const entries = [];

  // Which game each bowler is matched against, so a need is only ever read off that match
  const rivals = new Map();
  (matchPairs || []).forEach(([a, b]) => {
    rivals.set(a, [...(rivals.get(a) || []), b]);
    rivals.set(b, [...(rivals.get(b) || []), a]);
  });

  games.forEach((game, gameIndex) => {
    (game.players || []).forEach((player, playerIndex) => {
      entries.push({
        key: `b-${gameIndex}-${playerIndex}`,
        name: player.name || `Bowler #${gameIndex + 1}`,
        stats: calculatePlayerStats(player),
        shutout: getBowlerShutout(games, gameIndex, playerIndex, rivals.get(gameIndex)),
        isTeam: false,
      });
    });
  });

  return entries;
}

export function getTeamEntries(games = [], matchFormat, teamNames = [], teamHandicaps = [], teamPairs = null) {
  const layout = TEAM_LAYOUTS[matchFormat];
  if (!layout) return [];

  // Which teams are matched against each other in this format
  const rivals = new Map();
  (teamPairs || []).forEach(([a, b]) => {
    rivals.set(a, [...(rivals.get(a) || []), b]);
    rivals.set(b, [...(rivals.get(b) || []), a]);
  });

  return layout.map((gameIndices, teamIndex) => {
    const members = gameIndices
      .map((gi, index) => ({ player: games[gi]?.players?.[0], label: `Bowler #${index + 1}` }))
      .filter((member) => member.player);
    const players = members.map((member) => member.player);
    const playerStats = players.map((player) => calculatePlayerStats(player));

    // The bowler carrying the most of the side's wood, so the count can name them
    const top = members
      .map((member, index) => ({
        name: member.player.name || member.label,
        pins: playerStats[index].pinsDropped
      }))
      .sort((x, y) => y.pins - x.pins)[0];

    return {
      key: `t-${teamIndex}`,
      name: teamNames[teamIndex] || `Team ${teamIndex + 1}`,
      stats: calculateTeamStats(players, playerStats),
      woodTop: top && top.pins > 0 ? top : null,
      shutout: getTeamShutout(games, layout, teamIndex, teamNames, teamHandicaps, rivals.get(teamIndex)),
      isTeam: true,
    };
  });
}

/* -------------------------------- displays -------------------------------- */

export function getStatButtons(entry) {
  const { stats, isTeam, shutout } = entry;
  const buttons = [];

  if (stats.spareCounts.length > 0) {
    buttons.push({ label: 'Avg Spare Count', type: 'avg_spare_count', value: stats.avgSpareCount });
  }

  if (stats.strikeCounts.length > 0) {
    buttons.push({ label: 'Avg Strike Count', type: 'avg_strike_count', value: stats.avgStrikeCount });
  }

  if (stats.strikes > 0) {
    buttons.push({ label: 'Strike Count', type: 'strikes_count', value: stats.strikes });
  }

  if (stats.spares > 0) {
    buttons.push({ label: 'Spare Count', type: 'spares_count', value: stats.spares });
  }

  if (stats.marks > 0) {
    buttons.push({ label: 'Mark Count', type: 'marks_count', value: stats.marks });
  }

  if (stats.openFrames > 0) {
    buttons.push({ label: 'Open Frames', type: 'open_frames', value: stats.openFrames });
  }

  // Streaks stay individual - they don't aggregate meaningfully across a team
  if (!isTeam && stats.currentOpenStreak >= 2) {
    buttons.push({ label: 'Open Frame Streak', type: 'open_streak', value: stats.currentOpenStreak });
  }

  if (!isTeam && stats.currentMarkStreak >= 2) {
    buttons.push({ label: 'Mark Streak', type: 'mark_streak', value: stats.currentMarkStreak });
  }

  if (stats.potentialAllWood && stats.framesChecked >= 4) {
    buttons.push({ label: 'Potential All Wood Game!', type: 'potential_all_wood', value: '🔥' });
  }

  if (stats.pinsDropped > 0) {
    buttons.push({ label: 'Pins Dropped', type: 'pins_dropped', value: stats.pinsDropped });
  }

  // One button, named for the half of the match the side is in: bowling last it is the pins
  // that win, bowling first it is the pins that shut the door. The number is the one the
  // wording names, so "a mark and 8" reads as 18 - and a head to head shutout is only offered
  // once that figure is inside twenty, a bigger ask being the game's own story
  if (shutout && shutout.kind !== 'impossible') {
    // Held back to the mark alone, the button carries the mark's own ten pins with it - a tie
    // is never held back, nothing being claimed behind the mark
    const pinsShown = shutout.opponentFinished && !shutout.tie && shutout.ninthPending
      ? 10
      : (shutout.shownPins ?? shutout.pinsNeeded);

    if (isTeam || shutout.opponentFinished || pinsShown < 20) {
      buttons.push({
        label: shutout.tie
          ? 'Pins to Tie'
          : (shutout.opponentFinished ? 'Pins to Win' : 'Shutout Pins Needed'),
        type: 'shutout_pins',
        value: shutout.kind === 'safe' ? '✓' : pinsShown
      });
    }
  }

  return buttons;
}

function plural(count, singular, pluralForm) {
  return count !== 1 ? pluralForm : singular;
}

// Every wording comes from the stat catalog, so an edit made in the All Stats panel is
// what gets shown here too
export function getStatMessage(entry, statType) {
  const { name, stats, shutout } = entry;
  const pinS = (count) => plural(count, '', 's');

  switch (statType) {
    case 'avg_spare_count':
      if (stats.spareCounts.length === 0) return null;
      return randomStatMessage('avg-spare', { name, n: stats.avgSpareCount });

    case 'avg_strike_count':
      if (stats.strikeCounts.length === 0) return null;
      return randomStatMessage('avg-strike', { name, n: stats.avgStrikeCount });

    case 'strikes_count':
      return randomStatMessage('strikes-count', { name, n: stats.strikes, s: pinS(stats.strikes) });

    case 'spares_count':
      return randomStatMessage('spares-count', {
        name,
        n: stats.spares,
        s: pinS(stats.spares),
        ord: ordinal(stats.spares)
      });

    case 'marks_count':
      return randomStatMessage('marks-count', { name, n: stats.marks, s: pinS(stats.marks) });

    case 'open_frames':
      if (stats.openFrames === 0) return null;
      return randomStatMessage('open-count', { name, n: stats.openFrames, s: pinS(stats.openFrames) });

    case 'open_streak':
      if (stats.currentOpenStreak < 2) return null;
      return randomStatMessage('open-streak', { name, n: stats.currentOpenStreak });

    case 'mark_streak':
      if (stats.currentMarkStreak < 2) return null;
      return randomStatMessage('mark-streak', { name, n: stats.currentMarkStreak });

    case 'potential_all_wood':
      return stats.potentialAllWood && stats.framesChecked >= 4
        ? randomStatMessage('all-wood-potential', { name })
        : null;

    case 'pins_dropped': {
      if (stats.pinsDropped === 0) return null;
      const s = pinS(stats.pinsDropped);
      // A side's wood is read with the bowler carrying the most of it
      if (entry.isTeam && entry.woodTop) {
        return randomStatMessage('wood-count-team', {
          name,
          n: stats.pinsDropped,
          s,
          of: entry.woodTop.pins,
          who: entry.woodTop.name
        });
      }
      return randomStatMessage('wood-count', { name, n: stats.pinsDropped, s });
    }

    case 'shutout_pins': {
      if (!shutout || shutout.kind === 'impossible') return null;
      const {
        opponentName, pinsNeeded, shownPins, phrase, winPhrase, kind, opponentFinished, tie,
        stayAlive, spareAlive
      } = shutout;

      if (kind === 'safe') return randomStatMessage('shutout-complete', { name, opponent: opponentName });

      // A need a mark alone does not bring - the pins on this ball are what is said
      if (stayAlive != null) {
        return randomStatMessage('tenth-ball-alive', { name, n: stayAlive, s: pinS(stayAlive) });
      }

      // Part way through the last frame with the target out of reach of the pins still up:
      // the spare keeps the frame going, and only a win in the balance is worth the words
      if (spareAlive && opponentFinished) {
        return randomStatMessage('tenth-spare-alive', { name });
      }

      const shown = shownPins ?? pinsNeeded;

      // Bowling last it is the win, or the tie when that is all that is left; bowling first it
      // stays the pins that shut the door
      return randomStatMessage(
        tie ? 'pins-to-tie' : (opponentFinished ? 'pins-to-win' : 'shutout-pins'),
        {
          name,
          opponent: opponentName,
          shape: tie || !opponentFinished ? phrase : (winPhrase ?? phrase),
          n: shown,
          s: pinS(shown)
        }
      );
    }

    default:
      return null;
  }
}
}
