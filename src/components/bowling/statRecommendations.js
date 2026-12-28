// What is worth saying right now. Every rule watches one moment in the game and hands
// back a message with a weight - the heaviest are the best ones to show.
import { framesLevel, hdcpMadeUp } from './matchModel';
import { getFramePins, getFrameMarkCount } from './StatsCalculator';
import {
  getDisplayTotal, getFrameBalls, getPendingMarkPins, getPostedTotal, getRunningTotals
} from './ScoreCalculator';
import { statMessage, ordinal } from './statCatalog';

const plural = (count, singular, many) => (count === 1 ? singular : many);
const num = (value) => Number(value) || 0;
const pinS = (count) => plural(count, '', 's');

// A lead taken before the 5th frame is not worth a word - the game has barely started
const LEAD_MIN_FRAME = 5;

const BAGGER_WORDS = ['', '', 'double', 'turkey', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// How many bowlers are on one side - a comparison between two sides scales with the side
const perSide = (participant) => Math.max(1, participant.isTeam ? (participant.players || []).length : 1);

// The bowlers on a side whose own last finished frame left four pins or more standing. Wood
// belongs to the bowler who dropped it, never to the side, so a wood call is only ever said off
// that bowler's own ball - a teammate's frame that finished a moment ago is not this ball's,
// and a strike or a spare drops nothing at all.
function woodDroppers(participant) {
  const players = participant.isTeam ? (participant.players || []) : [participant];

  return players
    .filter((player) => {
      const frameNumber = player.lastFrameNumber || 0;
      if (!frameNumber) return false;
      // A frame already under way holds the ball that has just landed, and a ball on its way
      // is never a frame of wood
      if (getFrameBalls((player.frames || [])[frameNumber] || []).length > 0) return false;
      const pins = getFramePins((player.frames || [])[frameNumber - 1] || []);
      return pins !== null && 10 - pins >= 4;
    })
    .map((player) => player.key);
}

// The marks the side made in the frames it finished most recently
function lastMarks(participant) {
  const players = participant.isTeam ? (participant.players || []) : [participant];
  return players.map((player) => player.lastMark);
}

// The bowler on this side who threw the ball that has just landed - and only when that ball
// closed a frame. A frame already under way has made no mark yet, so a strike from earlier in
// the side's game is never read as this ball's story
function justThrew(participant, lastBowlerKey) {
  const players = participant.isTeam ? (participant.players || []) : [participant];
  const thrower = players.find((player) => player.key === lastBowlerKey);
  if (!thrower || !thrower.lastFrameNumber) return null;
  // A frame already under way holds the ball that has just landed
  if (getFrameBalls((thrower.frames || [])[thrower.lastFrameNumber] || []).length > 0) return null;
  return thrower;
}

// A side still owed pins off a mark - the total on its sheet is a projection, not a score
// yet, so the gap to the other side is only the pins still to come and never a lead
function carryingMark(participant) {
  const players = participant.isTeam ? (participant.players || []) : [participant];
  return players.some((player) => getPendingMarkPins(player.frames || []) > 0);
}

// What the last frame still has to find, said in the very words the stat panel reads it out
// in. The panel's own reading of the need is used, so a popup and the panel button can never
// name different pins for the same ball
function tenthNeedLine({ name, need }) {
  const say = (id, vars) => ({
    id,
    text: statMessage(id, { name, ...vars }, `${name}-${need.pins ?? 0}-${need.phrase || ''}`)
  });

  // A need a mark alone does not bring - the pins on this ball are what keeps the frame
  // alive, which is exactly the sentence the panel plays for it
  if (need.stayAlive != null) {
    return say('tenth-ball-alive', { n: need.stayAlive, s: pinS(need.stayAlive) });
  }

  // The pins still standing cannot bring the target and the spare alone does not either - the
  // spare is the only thing keeping the frame alive, so that is the whole sentence
  if (need.spareAlive) return say('tenth-spare-alive', {});

  // Nothing shaped yet - the pins are still being read
  if (!need.phrase) return null;

  // Only the tie can still be saved, so the frame is played for that
  if (need.tie) return say('pins-to-tie', { shape: need.phrase });

  // Bowling last, so the need is the win itself: "a mark and 5", "a spare and 7", "6 pins"
  return say('pins-to-win', { shape: need.winPhrase ?? need.phrase });
}

// A side's scratch total at the end of each frame - totals[4] is the score through four
// frames, totals[0] is nothing bowled yet
function rawTotalsByFrame(participant) {
  const players = participant.isTeam ? (participant.players || []) : [participant];
  const totals = [0];

  for (let frame = 1; frame <= 10; frame++) {
    // The scoreboard's own reading of the frame, so a mark still waiting on its bonus is
    // never counted as a shorter total than the one the viewer is looking at
    totals.push(players.reduce((sum, player) => (
      sum + (getRunningTotals(player.frames || [])[frame - 1] || 0)
    ), 0));
  }

  return totals;
}

// Whether the whole handicap cushion was already wiped out on an earlier frame. The frame
// the cushion goes is the erased stat's own moment; every frame after it is silence, so the
// percentage is never spoken again about pins that are already gone.
function hdcpErased(me, against) {
  const cushion = (against.handicap || 0) - (me.handicap || 0);
  if (cushion <= 0) return false;

  const mine = rawTotalsByFrame(me);
  const theirs = rawTotalsByFrame(against);
  const last = Math.min(me.framesEntered || 0, against.framesEntered || 0, 10) - 1;
  for (let frame = 1; frame <= last; frame++) {
    if (mine[frame] - theirs[frame] >= cushion) return true;
  }

  return false;
}

// The marks a side made across its last few finished frames, counting every bowler on it
function recentMarks(participant, endFrame, span) {
  const players = participant.isTeam ? (participant.players || []) : [participant];

  return players.reduce((sum, player) => {
    const frames = player.frames || [];
    let marks = 0;
    for (let i = Math.max(0, endFrame - span); i < endFrame; i++) {
      marks += getFrameMarkCount(frames[i] || [], i);
    }
    return sum + marks;
  }, 0);
}

// The number the board itself shows: the settled frames, plus the ten a mark still waiting on
// its bonus balls puts up. A spare's bonus ball is also the first ball of the next frame, and
// the ball by ball total counts it in both places - which is how a one pin lead once got said
// as ten. Everything said about the gap between two sides is read off this, never that.
export function boardTotal(frames = []) {
  return getPostedTotal(frames) + getPendingMarkPins(frames);
}

// A bowler's total before their last ball was thrown - the sheet is scored again with that
// box cleared, so the bonus pins the ball unlocked are taken back with it
function totalBeforeLastBall(frames = [], totalOf = getDisplayTotal) {
  const copy = frames.map((frame) => [...(frame || [])]);

  for (let i = Math.min(copy.length, 10) - 1; i >= 0; i--) {
    const frame = copy[i];
    for (let box = 2; box >= 0; box--) {
      if (frame[box] === undefined || frame[box] === '') continue;
      frame[box] = '';
      return totalOf(copy);
    }
  }

  return 0;
}

export function getRecommendedStats(model, options = {}) {
  if (!model) return [];

  // The tally stats can be switched off in the settings - the counts are still there to show
  // by hand, they just never break into the broadcast on their own
  const totalsAuto = options.totalsAutoPlay !== false;
  // The ball that has just landed, and who threw it. A lead can only change hands on a ball,
  // so that ball is the only moment the lead stat is ever read at
  const lastBowlerKey = options.lastBowlerKey || null;
  // The boards as they stood before the ball that has just landed, by bowler key. The desk
  // knows them exactly; without them the sheet has to be re-scored with its last ball taken
  // off, which is only right when that last ball is the one that has just landed
  const previousBoards = options.previousBoards || null;

  const { bowlers = [], teams = [], pairs = [], complete = false, teamMode = false } = model;
  const found = [];
  // How far the game has gone, for the early-frame rules below
  const latestFrame = bowlers.reduce((max, bowler) => Math.max(max, bowler.framesEntered), 0);

  // owners = who the stat is about, so a popup is always tied to the bowler who bowled.
  // autoShow false keeps a stat out of the automatic popups while still recommending it.
  // options.onApproach lets a stat be said as the bowler steps up, options.onBall as a ball
  // of the frame lands - everything else waits for a finished frame
  const add = (id, weight, message, owners = [], autoShow = true, options = {}) => {
    if (!message) return;
    if (found.some((rec) => rec.id === id || rec.message === message)) return;
    found.push({ id, weight, message, owners, autoShow, ...options });
  };

  /* ------------------------------ the result ------------------------------ */
  // Each match is called the moment its own last bowler is done - a four-way sheet says who
  // won this match now, rather than waiting for every other match to finish as well
  pairs.forEach(([a, b]) => {
    if (!a || !b || !a.finished || !b.finished) return;

    const margin = Math.abs(a.adjusted - b.adjusted);

    if (margin === 0) {
      add(
        `tie-${a.key}-${b.key}`,
        200,
        statMessage('result-tie', { a: a.name, b: b.name }, `${a.key}-${b.key}`),
        [a.key, b.key],
        true,
        { result: true }
      );
      return;
    }

    const winner = a.adjusted > b.adjusted ? a : b;
    const loser = a.adjusted > b.adjusted ? b : a;
    add(
      `win-${winner.key}-${winner.adjusted}`,
      200,
      statMessage('result-win', {
        winner: winner.name,
        loser: loser.name,
        n: margin,
        s: pinS(margin)
      }, `${winner.key}-${margin}`),
      [winner.key, loser.key],
      true,
      { result: true }
    );
  });

  /* -------------------------------- lead swing -------------------------------- */
  // A team sheet never calls a lead change - a side is several bowlers, so the swing reads
  // as noise. The stat is off in a team format and only ever spoken head to head.
  (teamMode ? [] : pairs).forEach(([a, b]) => {
    if (!a || !b || (a.finished && b.finished)) return;

    // Nothing to read without knowing which ball has just landed - the lead is never worked
    // out from the totals alone, or it ends up being called a frame after the fact. The desk
    // hands in the boards from before the ball, which says the same thing without guessing
    const thrower = lastBowlerKey
      ? (a.key === lastBowlerKey ? a : (b.key === lastBowlerKey ? b : null))
      : null;
    if (!thrower && !previousBoards) return;

    // A side still owed pins off a mark has a total that is only a floor, so the lead between
    // the two of them is not knowable yet - and a lead that cannot be said as it happens is
    // never said later, once the game has moved on past it
    if (carryingMark(a) || carryingMark(b)) return;

    // A lead taken before the fifth frame is not worth a word - the game has barely started
    if (Math.min(a.framesEntered, b.framesEntered) < LEAD_MIN_FRAME) return;

    // Two sides can only be in front of each other on the same number of frames - a side a
    // frame ahead is not leading, it is simply further along, and its extra frame is the
    // whole of the gap. Nothing is said until both have bowled the same number of frames.
    if (!framesLevel(a, b)) return;

    // The two sheets as they stood before this ball, and as they stand now - read off the
    // numbers the board shows, handicap included, so the pins spoken are the pins the viewer
    // can count. The side that did not throw has not moved at all
    const boardOf = (side) => boardTotal(side.frames || []) + (side.handicap || 0);
    // The two sheets as they stood before this ball, and as they stand now - read off the
    // numbers the board shows, handicap included, so the pins spoken are the pins the viewer
    // can count. The boards from before the ball are used as the desk handed them over, so a
    // ball entered anywhere on the sheet is read against what the board really said then
    const beforeOf = (side) => {
      const known = previousBoards ? previousBoards[side.key] : undefined;
      if (known !== undefined) return known;
      // Without a board from before the ball, only the side that threw it can be read off the
      // sheet itself. The other side's old total is unknown - the lead is left alone rather
      // than guessed at
      if (!thrower || side.key !== thrower.key) return null;
      return totalBeforeLastBall(side.frames || [], boardTotal) + (side.handicap || 0);
    };
    const leadBetween = (mine, theirs) => (mine === theirs ? null : (mine > theirs ? a : b));

    const beforeA = beforeOf(a);
    const beforeB = beforeOf(b);
    const before = beforeA === null || beforeB === null ? null : leadBetween(beforeA, beforeB);
    const now = leadBetween(boardOf(a), boardOf(b));

    // Level on the board - no lead to speak of
    if (!now) return;

    // The lead is only ever called when it has really changed hands. A side already in front
    // that has just widened its lead - or had it cut to one pin - has taken nothing, and the
    // gap on the board moving is not the lead moving
    if (before && before.key === now.key) return;

    // Without the boards from before the ball there is nothing to check a change of hands
    // against, so only the side that threw can be said to have taken it
    if (!previousBoards && (!thrower || now.key !== thrower.key)) return;

    const behind = now.key === a.key ? b : a;
    // The gap as the board reads it - a one pin lead is said as one pin
    const margin = Math.abs(boardOf(a) - boardOf(b));

    // Only ever about the side that now leads, and only ever on the ball that took it - a lead
    // is not announced later off somebody else's throw.
    // Above every streak and every side-by-side comparison - a lead changing hands is the
    // story of the game, and only a live win condition outranks it
    add(
      `lead-${now.key}-${a.ballsBowled + b.ballsBowled}`,
      168,
      statMessage('lead-taken', { name: now.name, n: margin, s: pinS(margin) }, `${now.key}-${a.ballsBowled + b.ballsBowled}-${margin}`),
      [now.key, behind.key],
      true,
      { onBall: true }
    );
  });

  /* ------------------------------ the 200 mark ------------------------------ */
  // Scratch only, never the handicap, and said on the ball that carries the game past 200.
  // Nothing outranks it - not a result and not a win condition
  bowlers.forEach((bowler) => {
    // A closed sheet is the final total's to announce
    if (bowler.finished) return;
    if (bowler.score < 200) return;
    // Only on the ball that carries the game past 200, never on every ball after it
    if (totalBeforeLastBall((bowler.frames || []).slice(0, 10)) >= 200) return;

    add(
      `crossed-200-${bowler.key}-${bowler.score}`,
      230,
      statMessage('crossed-200', { name: bowler.name, n: bowler.score }, `${bowler.key}-${bowler.score}`),
      [bowler.key],
      true,
      { topPriority: true }
    );
  });

  /* --------------------------- a big game in the books --------------------------- */
  // Their total read out as they leave the lanes - unless they are the last one to finish,
  // whose score the result of the match already carries
  bowlers.forEach((bowler) => {
    if (!bowler.finished || bowler.score < 200) return;
    if (bowlers.every((other) => other.key === bowler.key || other.finished)) return;

    add(
      `final-total-${bowler.key}-${bowler.score}`,
      198,
      statMessage('final-total', { name: bowler.name, n: bowler.score }, `${bowler.key}-${bowler.score}`),
      [bowler.key],
      true,
      { finalTotal: true }
    );
  });

  /* --------------------------- all wood watch --------------------------- */
  bowlers.forEach((bowler) => {
    const frames = (bowler.frames || []).slice(0, 10);
    let lostAt = -1;

    for (let i = 0; i < Math.min(frames.length, bowler.framesEntered); i++) {
      const pins = getFramePins(frames[i]);
      if (pins === null) break;
      if (pins < 10) {
        lostAt = i + 1;
        break;
      }
    }

    // Said in the frame it happened, and only once the run was worth talking about
    if (lostAt < LEAD_MIN_FRAME || lostAt !== bowler.framesEntered) return;

    add(
      `lost-wood-${bowler.key}-${lostAt}`,
      160,
      statMessage('lost-wood', { name: bowler.name }, `${bowler.key}-${lostAt}`),
      [bowler.key]
    );
  });

  // Nothing dropped at all, once there is a sheet to say it about: ten boxes in, past the
  // fourth frame, and said off a mark. It carries the weight to be said on its own turn
  // rather than losing every frame to a streak that only keeps growing because of it.
  bowlers.forEach((bowler) => {
    if (!bowler.stats.potentialAllWood || bowler.stats.pinsDropped !== 0) return;
    if (bowler.framesEntered < 4 || bowler.ballsBowled < 10) return;
    if (bowler.lastMark !== 'strike' && bowler.lastMark !== 'spare') return;
    // A bowler who has marked every frame is the all-mark stat's to say - same game, more behind it
    if (bowler.stats.marks === bowler.framesEntered) return;

    add(
      `allwood-${bowler.key}`,
      155,
      statMessage('all-wood', { name: bowler.name, n: bowler.framesEntered }, `${bowler.key}-allwood`),
      [bowler.key],
      true,
      { once: true }
    );
  });

  // Every frame so far marked - a clean game by marks, which is not the same as a clean game
  // by wood: ten pins over three balls is an open frame that drops nothing. Said once, off
  // the mark that has just landed, at the same weight as the all-wood game.
  bowlers.forEach((bowler) => {
    const frames = bowler.framesEntered;
    if (frames < 4) return;
    if (bowler.stats.marks !== frames) return;
    if (bowler.lastMark !== 'strike' && bowler.lastMark !== 'spare') return;

    add(
      `allmark-${bowler.key}`,
      155,
      statMessage('all-mark', { name: bowler.name, n: frames }, `${bowler.key}-${frames}`),
      [bowler.key],
      true,
      { once: true }
    );
  });

  /* ----------------------------- strikes in a row ----------------------------- */
  bowlers.forEach((bowler) => {
    const streak = bowler.stats.currentStrikeStreak || 0;
    if (streak < 2) return;

    const word = BAGGER_WORDS[Math.min(streak, 10)];
    const line = streak === 2 ? 'strike-double' : streak === 3 ? 'strike-turkey' : 'strike-bagger';

    add(
      `bagger-${bowler.key}-${streak}`,
      155 + Math.min(streak, 10),
      statMessage(line, { name: bowler.name, n: streak, word }, `${bowler.key}-${streak}`),
      [bowler.key]
    );
  });

  /* --------------------------- the first mark of the game --------------------------- */
  // A bowler's own first mark and the game's first mark are two different moments: the first
  // one is theirs however late it comes, the second only ever goes out once
  const gameStrikes = bowlers.reduce((sum, bowler) => sum + bowler.stats.strikes, 0);
  const gameSpares = bowlers.reduce((sum, bowler) => sum + bowler.stats.spares, 0);

  bowlers.forEach((bowler) => {
    const frame = bowler.lastFrameNumber;
    // A first mark in the opening frames is at hand in the panel but never pushed to the
    // broadcast by itself - it only goes out once the game is past its fifth frame
    const autoShowFirstMark = frame > 5;

    if (bowler.lastMark === 'strike' && bowler.stats.strikes === 1) {
      add(
        `first-strike-${bowler.key}-${frame}`,
        88,
        statMessage('first-strike', { name: bowler.name }, `${bowler.key}-fs`),
        [bowler.key],
        autoShowFirstMark
      );
      if (gameStrikes === 1) {
        // One id for the whole game, so it can never be said a second time
        add(
          'first-strike-game',
          92,
          statMessage('first-strike-game', { name: bowler.name }, `${bowler.key}-fsg`),
          [bowler.key],
          autoShowFirstMark
        );
      }
    } else if (bowler.lastMark === 'spare' && bowler.stats.spares === 1) {
      add(
        `first-spare-${bowler.key}-${frame}`,
        86,
        statMessage('first-spare', { name: bowler.name }, `${bowler.key}-fp`),
        [bowler.key],
        autoShowFirstMark
      );
      if (gameSpares === 1) {
        add(
          'first-spare-game',
          90,
          statMessage('first-spare-game', { name: bowler.name }, `${bowler.key}-fpg`),
          [bowler.key],
          autoShowFirstMark
        );
      }
    }
  });

  /* ------------------------------ the 10th frame ------------------------------ */
  // The last frame, once the opponent's last frame is on the sheet: what is left to win,
  // said in the balls that can still bring it. Nothing is said while the opponent is still
  // bowling - until their sheet is closed there is no target to read.
  pairs.forEach(([a, b]) => {
    if (complete || !a || !b) return;

    [[a, b], [b, a]].forEach(([me, opponent]) => {
      if (me.framesEntered < 9 || !opponent.finished) return;

      const frameBalls = getFrameBalls((me.frames || [])[9] || []);
      // The approach is the shutout stat's to say - this reads the frame as it is bowled
      if (frameBalls.length === 0) return;

      if (frameBalls.length >= 3) return;

      // The need is the match's own reading of it - the very object the stat panel builds
      // its button from - so the popup and the panel can never name different pins
      const shutout = me.shutout;
      if (!shutout) return;
      const need = {
        kind: shutout.kind,
        tie: shutout.tie,
        pins: shutout.pinsNeeded,
        phrase: shutout.phrase,
        winPhrase: shutout.winPhrase,
        stayAlive: shutout.stayAlive,
        spareAlive: shutout.spareAlive
      };

      // The pins they needed are on the sheet - the win is in
      if (need.kind === 'safe') {
        add(
          `won-${me.key}`,
          172,
          statMessage('tenth-won', { name: me.name }, me.key),
          [me.key],
          true,
          { onBall: true }
        );
        return;
      }

      // Said in the panel's own words - and nothing at all once the pins are out of reach
      const line = tenthNeedLine({ name: me.name, need });
      if (!line) return;

      add(
        `needs-win-${me.key}-${need.pins ?? 0}-${frameBalls.length}`,
        168,
        line.text,
        [me.key],
        true,
        { onBall: true }
      );
    });
  });

  /* --------------------------- one bowler carrying a team --------------------------- */
  teams.forEach((team) => {
    if ((team.players || []).length < 3) return;

    team.players.forEach((bowler) => {
      const rest = team.stats.marks - bowler.stats.marks;
      if (bowler.stats.marks >= 3 && bowler.stats.marks > rest) {
        add(
          `carry-${bowler.key}-${bowler.stats.marks}`,
          87,
          statMessage('carry-team', {
            name: bowler.name,
            n: bowler.stats.marks,
            s: pinS(bowler.stats.marks),
            team: team.name,
            rest
          }, `${bowler.key}-${bowler.stats.marks}`),
          [bowler.key]
        );
      }
    });
  });

  /* ----------------------------- handicap made up ----------------------------- */
  pairs.forEach(([a, b]) => {
    if (!a || !b) return;

    [[a, b], [b, a]].forEach(([me, opponent]) => {
      // Only a fair read once both sides have bowled the same number of frames
      if (!framesLevel(me, opponent)) return;

      // A cushion already wiped out is never said again - not the whole of it, and not a
      // percentage of the pins that went with it
      if (hdcpErased(me, opponent)) return;

      const madeUp = hdcpMadeUp(me, opponent);
      // Worth saying as soon as a real chunk of the cushion is gone
      if (madeUp === null || madeUp < 20) return;

      // A percentage only reads as a story when the cushion is going faster than the game is -
      // 27% made up in the fifth frame is no story at all, 60% before the sixth is
      if (madeUp <= (me.framesEntered || 0) * 10) return;

      const cushion = (opponent.handicap || 0) - (me.handicap || 0);
      if (madeUp >= 100) {
        add(
          `hdcp-full-${me.key}`,
          // Wiping the cushion out is the bigger story, so it outranks every mark streak
          167,
          statMessage('hdcp-full', { name: me.name, opponent: opponent.name, n: cushion }, `${me.key}-${cushion}`),
          [me.key],
          true,
          // Said once, and it takes the rest of the handicap talk with it
          { family: `hdcp-${me.key}`, closesFamily: true }
        );
      } else {
        add(
          `hdcp-part-${me.key}-${madeUp}`,
          91,
          statMessage('hdcp-part', {
            name: me.name,
            opponent: opponent.name,
            n: madeUp,
            cushion
          }, `${me.key}-${madeUp}`),
          [me.key],
          true,
          { family: `hdcp-${me.key}` }
        );
      }
    });
  });

  /* ---------------------------- streaks and shutouts ---------------------------- */
  bowlers.forEach((bowler) => {
    const markStreak = bowler.stats.currentMarkStreak || 0;
    const spareStreak = bowler.stats.currentSpareStreak || 0;

    // A run of marks says everything a spare streak would and more - a spare, a strike and
    // two more spares is a four frame mark streak, never "two spares in a row"
    if (markStreak >= 3) {
      add(
        `mark-streak-${bowler.key}-${markStreak}`,
        // Kept under the all-mark game, the team sweep and doubles or better, which are all
        // the same run said with more behind it
        144 + Math.min(markStreak, 10),
        statMessage('mark-streak', { name: bowler.name, n: markStreak }, `${bowler.key}-${markStreak}`),
        [bowler.key]
      );
    }

    // A spare streak is only its own story when the run is not already a mark streak
    if (spareStreak >= 2 && markStreak < 3) {
      add(
        `spare-streak-${bowler.key}-${spareStreak}`,
        152 + Math.min(spareStreak, 10),
        statMessage('spare-streak', { name: bowler.name, n: spareStreak }, `${bowler.key}-sp${spareStreak}`),
        [bowler.key]
      );
    }

    if (bowler.stats.currentOpenStreak >= 3) {
      // At hand in the panel, never pushed to the broadcast on its own
      add(
        `open-streak-${bowler.key}-${bowler.stats.currentOpenStreak}`,
        70,
        statMessage('open-streak', { name: bowler.name, n: bowler.stats.currentOpenStreak }, `${bowler.key}-${bowler.stats.currentOpenStreak}`),
        [bowler.key],
        false
      );
    }

    // Read out as the bowler steps on the approach - before their throw, or the moment the
    // other side finishes - so it has to outrank the frame that just ended.
    // Only before the frame starts: the pins a frame has to bring are a target for the whole
    // frame, so they never shrink ball by ball as the frame is being bowled
    // The frame the bowler is standing in - the last frame stays in play until all three
    // of its balls are down
    const frameBalls = getFrameBalls((bowler.frames || [])[Math.min(bowler.framesEntered, 9)] || []);
    // A team format reads its win condition on the teams below, so a bowler is never said to
    // need pins to beat somebody on the other side
    if (!teamMode && !complete && !bowler.finished && bowler.shutout) {
      const {
        pinsNeeded, shownPins, frameStartPins, phrase, winPhrase, opponentName, opponentFinished,
        kind, tie, stayAlive, spareAlive
      } = bowler.shutout;

      // Bowling last, the need is the win itself and is said in the marks it takes - thirteen
      // pins is "a mark and 3"; bowling first it stays the pins that shut the door
      const shapeFor = (id) => (id === 'pins-to-win' ? (winPhrase ?? phrase) : phrase);

      // A need a mark alone does not bring - the frame is only still alive on the pins this
      // ball carries, so the stay of execution is said, never a mark that does not settle it
      const needLine = (id, seed) => (stayAlive != null
        ? statMessage('tenth-ball-alive', { name: bowler.name, n: stayAlive, s: pinS(stayAlive) }, `${bowler.key}-alive`)
        // The spare that keeps a win alive is only ever said where the win is on the line
        : (spareAlive && opponentFinished
          ? statMessage('tenth-spare-alive', { name: bowler.name }, `${bowler.key}-spare-alive`)
          : statMessage(id, { name: bowler.name, opponent: opponentName, shape: shapeFor(id) }, seed)));

      // The target is only ever a target while the side is still on the lanes
      if (kind === 'need') {
        if (opponentFinished) {
          // Bowling last: the opponent's sheet is closed, so the target is exact and the need
          // is said in the shots that bring it. Read as the bowler steps up - once the frame
          // is under way the ball-by-ball stat above has it
          if (frameBalls.length === 0) {
            add(
              `pins-to-win-${bowler.key}-${pinsNeeded}`,
              170,
              needLine(tie ? 'pins-to-tie' : 'pins-to-win', `${bowler.key}-${pinsNeeded}`),
              [bowler.key],
              true,
              // A win condition is never talked over by a lesser stat
              { onApproach: true, winCondition: true }
            );
          }
        } else if ((shownPins ?? pinsNeeded) <= 19
          && (frameBalls.length === 0 || frameStartPins <= 19)) {
          // Bowling first: the pins that put the game out of reach. Judged on the figure the
          // call names - "a mark and 8" is 18, inside the twenty a mark and 9 covers - and, once
          // the frame is under way, on what it began with, so a frame that opened with a bigger
          // ask never gets the call however few pins are left part way through it

          // Said once - the target moves every frame, and the same call repeated with a new
          // number is the one thing that turns a broadcast into a running scoreboard
          add(
            `shutout-${bowler.key}`,
            170,
            needLine('shutout-pins', `${bowler.key}-${pinsNeeded}`),
            [bowler.key],
            true,
            // Said as the bowler steps up, and only ever for the bowler who is up
            { onApproach: true, once: true }
          );
        }
      }
    }
  });

  /* --------------------------- what a team still needs --------------------------- */
  // In a team format the target belongs to the side, never to one bowler against a bowler on
  // the other side - the pins are what the team has to bring between them
  if (teamMode) {
    teams.forEach((team) => {
      if (complete || team.finished || !team.shutout) return;

      const { pinsNeeded, phrase, opponentName, opponentFinished, kind } = team.shutout;
      if (kind !== 'need') return;

      // A target only means something once every bowler on the side is in the tenth frame
      if (team.framesEntered < 9) return;

      // Only an ask the side can still answer between them - twenty pins a bowler, so 40 in
      // a 2v2, 60 in a 3v3 and 80 in a 4v4. A bigger ask is the game's to settle, not a
      // shutout call, and saying it frame after frame is what floods the late game
      // An exact win target, with the other side already off the lanes, is a different call
      // and is never held back
      if (!opponentFinished && pinsNeeded >= 20 * perSide(team)) return;

      // Said once a match, whatever the number - the ask shrinks every frame, and reading it
      // out again each time it moves is the same story told over and over
      add(
        `team-need-${team.key}`,
        170,
        statMessage(opponentFinished ? 'pins-to-win' : 'shutout-pins', {
          name: team.name,
          opponent: opponentName,
          shape: phrase
        }, `${team.key}-${pinsNeeded}`),
        [team.key],
        true,
        { onApproach: true, winCondition: opponentFinished, once: true }
      );
    });
  }

  /* --------------------------- side by side comparisons --------------------------- */
  pairs.forEach(([a, b]) => {
    if (!a || !b) return;

    // A comparison is worth two per bowler - eight marks apart in a 4v4, two in a 1v1
    const perBowler = perSide(a);

    // The tenth frame belongs to the win conditions, so no count of marks is read over the
    // top of them - the marks, strikes, spares and mark percentage comparisons all stop once
    // either side is in its last frame
    const tenthFrame = (a.framesEntered || 0) >= 9 || (b.framesEntered || 0) >= 9;

    // Only off the frame of the side that is ahead on marks or strikes, so it is said
    // about the bowler who just bowled
    const markGap = Math.abs(a.stats.marks - b.stats.marks);
    if (!tenthFrame && markGap >= 2 * perBowler) {
      const [high, low] = a.stats.marks >= b.stats.marks ? [a, b] : [b, a];
      // Only once the side in front has just thrown another mark
      const justMarked = lastMarks(high).some((mark) => mark === 'strike' || mark === 'spare');
      if (justMarked) {
        add(
          `cmp-marks-${high.key}-${high.stats.marks}-${low.stats.marks}`,
          82 + Math.min(markGap, 10),
          statMessage('cmp-marks', {
            high: high.name,
            low: low.name,
            other: low.stats.marks,
            n: high.stats.marks,
            s: pinS(high.stats.marks)
          }, `${high.key}-${high.stats.marks}-${low.stats.marks}`),
          [high.key]
        );
      }
    }

    const strikeGap = Math.abs(a.stats.strikes - b.stats.strikes);
    if (!tenthFrame && strikeGap >= 2 * perBowler) {
      const [high, low] = a.stats.strikes >= b.stats.strikes ? [a, b] : [b, a];
      // Only directly after a strike by the side in front - the ball that has just landed,
      // thrown by one of its own bowlers. A strike from earlier in the side's game is not
      // this ball's story, and a frame that finished on a plain ten is no strike at all
      const thrower = justThrew(high, lastBowlerKey);
      if (thrower && thrower.lastMark === 'strike') {
        add(
          `cmp-strikes-${high.key}-${high.stats.strikes}-${low.stats.strikes}`,
          80 + Math.min(strikeGap, 10),
          statMessage('cmp-strikes', {
            high: high.name,
            low: low.name,
            other: low.stats.strikes,
            n: high.stats.strikes,
            s: pinS(high.stats.strikes)
          }, `${high.key}-${high.stats.strikes}-${low.stats.strikes}`),
          [high.key]
        );
      }
    }

    const spareGap = Math.abs(a.stats.spares - b.stats.spares);
    if (!tenthFrame && spareGap >= 2 * perBowler) {
      const [high, low] = a.stats.spares >= b.stats.spares ? [a, b] : [b, a];
      // Only once the side in front has just converted another spare - a count of spares
      // is not news off a frame that was not one
      if (lastMarks(high).includes('spare')) {
        add(
          `cmp-spares-${high.key}-${high.stats.spares}-${low.stats.spares}`,
          78 + Math.min(spareGap, 10),
          statMessage('cmp-spares', {
            high: high.name,
            low: low.name,
            other: low.stats.spares,
            n: high.stats.spares,
            s: pinS(high.stats.spares)
          }, `${high.key}-${high.stats.spares}-${low.stats.spares}`),
          [high.key]
        );
      }
    }

    // A wood comparison only reads as a story when the gap is real - seven pins per
    // bowler, or six while the first two frames are still settling
    const dropGap = Math.abs(a.stats.pinsDropped - b.stats.pinsDropped);
    if (dropGap >= (latestFrame <= 2 ? 6 : 7) * perBowler) {
      const [clean, messy] = a.stats.pinsDropped <= b.stats.pinsDropped ? [a, b] : [b, a];
      // Said off the frame the wood was dropped in, so that bowler leads the line - and only
      // when that frame really lost some, four pins or more, never off a strike or a spare
      const droppers = woodDroppers(messy);
      if (droppers.length > 0) {
        add(
          `cmp-wood-${clean.key}-${clean.stats.pinsDropped}-${messy.stats.pinsDropped}`,
          80 + Math.min(dropGap, 12),
          statMessage('cmp-wood', {
            high: messy.name,
            low: clean.name,
            other: clean.stats.pinsDropped,
            n: messy.stats.pinsDropped,
            s: pinS(messy.stats.pinsDropped)
          }, `${messy.key}-${messy.stats.pinsDropped}-${clean.stats.pinsDropped}`),
          droppers
        );
      }
    }

    // The side making more of its frames while behind on pins - the sharpest comparison there
    // is, so it outranks every other one. Scratch pins only, never the handicap, and said off
    // a mark from that side, since the mark is what makes the story worth telling.
    // A percentage of frames marked is not a story until the sixth frame - before that one
    // open frame swings it wildly
    // A percentage comparison is about how each side is bowling, so it says nothing once a
    // handicap is in play - the scoreboard already carries that difference
    const hdcpInPlay = Boolean(a.handicap) || Boolean(b.handicap);
    if (!hdcpInPlay && !tenthFrame && latestFrame >= 6 && a.stats.totalFrames > 0 && b.stats.totalFrames > 0 && a.marksPct !== b.marksPct) {
      const [sharp, blunt] = a.marksPct > b.marksPct ? [a, b] : [b, a];
      const sharpMarked = lastMarks(sharp).some((mark) => mark === 'strike' || mark === 'spare');
      if (sharp.score < blunt.score && sharpMarked) {
        add(
          `cmp-mark-pct-${sharp.key}-${sharp.marksPct}-${blunt.marksPct}`,
          97,
          statMessage('cmp-mark-pct', {
            high: sharp.name,
            low: blunt.name,
            other: blunt.marksPct,
            n: sharp.marksPct
          }, `${sharp.key}-${sharp.marksPct}-${blunt.marksPct}`),
          [sharp.key]
        );
      }
    }

    const spareAvgGap = Math.abs(num(a.stats.avgSpareCount) - num(b.stats.avgSpareCount));
    if (a.stats.spareCounts.length > 0 && b.stats.spareCounts.length > 0 && spareAvgGap >= 2) {
      const [high, low] = num(a.stats.avgSpareCount) >= num(b.stats.avgSpareCount) ? [a, b] : [b, a];
      add(
        `cmp-spare-avg-${high.key}-${high.stats.avgSpareCount}-${low.stats.avgSpareCount}`,
        76,
        statMessage('cmp-spare-avg', {
          high: high.name,
          low: low.name,
          other: low.stats.avgSpareCount,
          n: high.stats.avgSpareCount
        }, `${high.key}-${high.stats.avgSpareCount}`),
        [a.key, b.key],
        // An average pin count is never worth breaking into the broadcast on its own
        false
      );
    }

    const strikeAvgGap = Math.abs(num(a.stats.avgStrikeCount) - num(b.stats.avgStrikeCount));
    if (a.stats.strikeCounts.length > 0 && b.stats.strikeCounts.length > 0 && strikeAvgGap >= 2) {
      const [high, low] = num(a.stats.avgStrikeCount) >= num(b.stats.avgStrikeCount) ? [a, b] : [b, a];
      add(
        `cmp-strike-avg-${high.key}-${high.stats.avgStrikeCount}-${low.stats.avgStrikeCount}`,
        74,
        statMessage('cmp-strike-avg', {
          high: high.name,
          low: low.name,
          other: low.stats.avgStrikeCount,
          n: high.stats.avgStrikeCount
        }, `${high.key}-${high.stats.avgStrikeCount}`),
        [a.key, b.key],
        // An average pin count is never worth breaking into the broadcast on its own
        false
      );
    }
  });

  /* ---------------------- the last few frames, side by side ---------------------- */
  // A team format has enough bowlers on each side for "the last three frames" to be a story
  // of its own. Only the window where the gap in marks is widest is worth saying, and a
  // window has to show a mark a frame of daylight for every frame it covers - two frames
  // need two marks between the sides, three need three, four need four
  if (teamMode) {
    pairs.forEach(([a, b]) => {
      if (!a || !b) return;

      // Both sides read over the same frames - the ones they have both finished
      const end = Math.min(a.framesEntered, b.framesEntered, 10);
      if (end < 2) return;

      let best = null;
      for (let span = 2; span <= Math.min(4, end); span++) {
        const mine = recentMarks(a, end, span);
        const theirs = recentMarks(b, end, span);
        const gap = Math.abs(mine - theirs);
        if (gap < span) continue;
        // A tie goes to the shorter run - the same gap in fewer frames is the hotter streak
        if (!best || gap > best.gap) best = { span, gap, mine, theirs };
      }
      if (!best) return;

      const high = best.mine >= best.theirs ? a : b;
      const low = high === a ? b : a;
      const highMarks = Math.max(best.mine, best.theirs);
      const lowMarks = Math.min(best.mine, best.theirs);

      // Only off the side in front, and only when one of its bowlers has just marked
      const owners = (high.players || [])
        .filter((player) => player.lastMark === 'strike' || player.lastMark === 'spare')
        .map((player) => player.key);
      if (owners.length === 0) return;

      add(
        `recent-marks-${high.key}-${best.span}-${highMarks}-${lowMarks}`,
        88 + Math.min(best.gap, 8),
        statMessage('recent-marks', {
          high: high.name,
          low: low.name,
          n: highMarks,
          other: lowMarks,
          s: pinS(highMarks),
          f: best.span
        }, `${high.key}-${best.span}-${highMarks}-${lowMarks}`),
        owners,
        true,
        // Said again once the gap has grown by two marks or more - the same story in a wider
        // window is not news, a widening one is
        { family: `recent-${high.key}`, familyGap: best.gap }
      );
    });
  }

  /* ---------------------- a whole frame marked by one side ---------------------- */
  // A 3v3 or 4v4 has enough bowlers on a side for all of them to mark the same frame - the
  // whole team puts a mark on the board in it
  if (teamMode) {
    teams.forEach((team) => {
      const players = team.players || [];
      if (players.length < 3) return;

      const frame = Math.min(team.framesEntered, 10);
      if (frame < 1) return;

      const index = frame - 1;
      const everyBowlerMarked = players.every((player) => (
        getFrameMarkCount((player.frames || [])[index] || [], index) > 0
      ));
      if (!everyBowlerMarked) return;

      // Said off the bowler who has bowled that frame, so it comes with a ball of its own
      const owners = players
        .filter((player) => player.lastFrameNumber === frame)
        .map((player) => player.key);
      if (owners.length === 0) return;

      add(
        `team-frame-${team.key}-${frame}`,
        // Above every mark streak, but a double or better still leads the way
        156,
        statMessage('team-mark-frame', { name: team.name, ord: ordinal(frame), n: players.length }, `${team.key}-${frame}`),
        owners
      );
    });
  }

  /* --------------------------- always something honest --------------------------- */
  [...bowlers, ...teams].forEach((participant) => {
    const { strikes, spares, marks, openFrames, pinsDropped, avgSpareCount, avgStrikeCount } = participant.stats;
    const owners = [participant.key];

    // A mark has just landed, so the counts are what there is to say when nothing bigger -
    // a streak, a comparison, a percentage - applies. The count of the mark just made leads
    // its siblings, and a team reads it off whichever of its bowlers just made the mark -
    // a teammate stepping up to bowl is not the moment to read out what somebody else did.
    const marking = (kind) => {
      const list = participant.isTeam ? (participant.players || []) : [participant];
      return list
        .filter((player) => (
          kind === 'mark'
            ? player.lastMark === 'strike' || player.lastMark === 'spare'
            : player.lastMark === kind
        ))
        .map((player) => player.key);
    };

    const strikeOwners = marking('strike');
    const spareOwners = marking('spare');
    const markOwners = marking('mark');

    // A single one is the "first mark" stat's job - a tally of one reads oddly
    if (strikes > 1) {
      add(
        `strikes-${participant.key}-${strikes}`,
        34 + Math.min(strikes, 6) + (strikeOwners.length ? 6 : 0),
        statMessage('strikes-count', { name: participant.name, n: strikes, s: pinS(strikes) }, `${participant.key}-${strikes}`),
        strikeOwners.length ? strikeOwners : owners,
        totalsAuto && strikeOwners.length > 0
      );
    }
    if (spares > 1) {
      add(
        `spares-${participant.key}-${spares}`,
        30 + Math.min(spares, 6) + (spareOwners.length ? 8 : 0),
        statMessage('spares-count', {
          name: participant.name,
          n: spares,
          s: pinS(spares),
          ord: ordinal(spares)
        }, `${participant.key}-${spares}`),
        spareOwners.length ? spareOwners : owners,
        totalsAuto && spareOwners.length > 0
      );
    }
    if (marks > 1) {
      add(
        `marks-${participant.key}-${marks}`,
        28,
        statMessage('marks-count', { name: participant.name, n: marks, s: pinS(marks) }, `${participant.key}-${marks}`),
        markOwners.length ? markOwners : owners,
        totalsAuto && markOwners.length > 0
      );
    }
    if (openFrames > 0) {
      // Good to have at hand, but never worth breaking into the broadcast on its own
      add(
        `opens-${participant.key}-${openFrames}`,
        24,
        statMessage('open-count', { name: participant.name, n: openFrames, s: pinS(openFrames) }, `${participant.key}-${openFrames}`),
        owners,
        false
      );
    }
    if (num(avgSpareCount) > 0) {
      add(
        `avg-spare-${participant.key}-${avgSpareCount}`,
        18,
        statMessage('avg-spare', { name: participant.name, n: avgSpareCount }, `${participant.key}-${avgSpareCount}`),
        owners,
        false
      );
    }
    if (num(avgStrikeCount) > 0) {
      add(
        `avg-strike-${participant.key}-${avgStrikeCount}`,
        17,
        statMessage('avg-strike', { name: participant.name, n: avgStrikeCount }, `${participant.key}-${avgStrikeCount}`),
        owners,
        false
      );
    }
    if (pinsDropped > 0) {
      // Wood is only said off the frame that has just finished, and only when that frame
      // really lost some - four pins or more. A strike or a spare in it drops nothing, so a
      // side is never told its wood right after one.
      const droppers = woodDroppers(participant);
      const lostNow = droppers.length > 0;
      // A team's wood said off a real six box outranks the bowler's own count and a run of
      // open frames. Anything less is only worth having at hand.
      const sixBox = participant.isTeam && lostNow;

      // A side's wood is read with the bowler behind it: the one whose ball has just landed,
      // and the one carrying the most of it when the wood was dropped a ball earlier
      const dropped = (participant.players || [])
        .filter((player) => droppers.includes(player.key))
        .sort((x, y) => (y.stats.pinsDropped || 0) - (x.stats.pinsDropped || 0));
      const dropper = participant.isTeam
        ? (dropped.find((player) => player.key === lastBowlerKey) || dropped[0])
        : null;

      add(
        `wood-${participant.key}-${pinsDropped}`,
        sixBox ? 74 + Math.min(pinsDropped, 10) : 14 + Math.min(pinsDropped, 10),
        dropper
          ? statMessage('wood-count-team', {
              name: participant.name,
              n: pinsDropped,
              s: pinS(pinsDropped),
              of: dropper.stats.pinsDropped,
              who: dropper.name
            }, `${participant.key}-${pinsDropped}-${dropper.key}`)
          : statMessage('wood-count', { name: participant.name, n: pinsDropped, s: pinS(pinsDropped) }, `${participant.key}-${pinsDropped}`),
        // A team's wood belongs to the bowler whose frame it was, so it is only ever said off
        // that bowler's own ball - never off a teammate's strike or spare
        lostNow ? droppers : owners,
        // Worth breaking into the broadcast off a frame that lost four pins of wood or more,
        // and for a bowler only once five are gone from the game
        sixBox || (!participant.isTeam && pinsDropped >= 5 && lostNow)
      );
    }
  });

  /* --------------------------- nothing to shout about yet --------------------------- */
  // The first two frames are still settling - only a mark, or six pins of wood gone
  // across them, is worth a word before frame three
  if (latestFrame > 0 && latestFrame <= 2) {
    const notable = new Set();

    bowlers.forEach((bowler) => {
      if (!bowler.lastFrameNumber) return;

      const marked = bowler.lastMark === 'strike' || bowler.lastMark === 'spare';
      if (!marked && bowler.stats.pinsDropped < 6) return;

      notable.add(bowler.key);
      teams.forEach((team) => {
        if ((team.players || []).some((player) => player.key === bowler.key)) notable.add(team.key);
      });
    });

    return found
      .filter((rec) => rec.owners.some((key) => notable.has(key)))
      .sort((a, b) => b.weight - a.weight);
  }

  return found.sort((a, b) => b.weight - a.weight);
}
