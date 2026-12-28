import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Radio, Settings2 } from 'lucide-react';
import BroadcastBoard from '@/components/bowling/BroadcastBoard';
import FitScale from '@/components/bowling/FitScale';
import InputPanel, { INPUT_SHEET_WIDTH } from '@/components/bowling/InputPanel';
import CustomizationPanel from '@/components/bowling/CustomizationPanel';
import StatsControlPanel from '@/components/bowling/StatsControlPanel';
import PinnedSettingsBar from '@/components/bowling/PinnedSettingsBar';
import BowlerIntroInputs from '@/components/bowling/BowlerIntroInputs';
import AnnouncementInputs from '@/components/bowling/AnnouncementInputs';
import MobileScoreView from '@/components/bowling/MobileScoreView';
import LiveBroadcastPanel from '@/components/bowling/LiveBroadcastPanel';
import ErrorBoundary from '@/components/ErrorBoundary';
import { getUpGameIndexes, getPairCount, isFrameDone } from '@/components/bowling/upNext';
import { withSpareZero } from '@/components/bowling/rollInput';
import { buildMatchModel } from '@/components/bowling/matchModel';
import { getRecommendedStats, boardTotal } from '@/components/bowling/statRecommendations';
import { useWordingVersion } from '@/components/bowling/statWording';
import { TEAM_LAYOUTS } from '@/components/bowling/StatsCalculator';
import { DEFAULT_SETTINGS } from '@/components/bowling/defaultSettings';
import { setGameType, GAME_TYPE_OPTIONS, GAME_TYPES } from '@/components/bowling/gameRules';
import { MATCH_FORMATS } from '@/components/bowling/matchFormats';
import { getVisibleFrames } from '@/components/bowling/broadcastData';
import { getLiveKey, loadLiveSession, saveLiveSession } from '@/lib/liveSession';
import { loadDesk, saveDesk } from '@/lib/deskStorage';
import { useIsMobile } from '@/hooks/use-mobile';

// The default look and the match formats live in their own modules, so the live broadcast
// overlay reads exactly the same ones the scoreboard does.

// A bowler starts with no name at all - the input shows "Bowler #1" as a placeholder until one
// is typed, so nobody has to clear a made-up name out of the box before typing their own
const createEmptyPlayer = () => ({
  name: '',
  info: '',
  wl: '',
  intro: '',
  frames: Array(10).fill(null).map(() => []),
});

const createEmptyGame = (gameIndex) => ({
  players: [createEmptyPlayer(gameIndex)],
});

// A saved sheet comes back only as far as it still looks like a sheet - a game that lost its
// bowlers is a fresh one rather than a hole in the desk
const restoreGames = (saved, format) => {
  const count = MATCH_FORMATS[format]?.games || 2;
  return Array.from({ length: count }, (_, index) => {
    const game = saved?.[index];
    if (!game || !Array.isArray(game.players) || !game.players.length) return createEmptyGame(index);
    // Every restored bowler comes back with ten frames to write in. A saved sheet that came back
    // without them would leave the score input with nothing to draw, and it stayed blank until
    // the scores were cleared - so the frames are rebuilt here instead
    return {
      ...game,
      players: game.players.map((player) => ({
        ...createEmptyPlayer(),
        ...player,
        frames: Array.from({ length: 10 }, (_, frame) => (
          Array.isArray(player?.frames?.[frame]) ? player.frames[frame] : []
        ))
      }))
    };
  });
};

// The scoreboard. Used as the desktop broadcast desk, and - opened from the scorekeeper's QR
// code - as the phone that scores the game the streamer set up.
export default function DuckpinCalculator({ sessionKey = null, mobile = false }) {
  // The desk remembers itself between draws, so a reload or a page that had to redraw itself
  // after a hiccup comes back to the same game. A phone scoring somebody else's game reads it
  // from the broadcast instead, so it never keeps a copy of its own
  const restored = useMemo(() => (sessionKey ? null : loadDesk()), [sessionKey]);
  const restoredFormat = MATCH_FORMATS[restored?.matchFormat] ? restored.matchFormat : '1v1';

  const [matchFormat, setMatchFormat] = useState(restoredFormat);
  // On a phone the preview is drawn at its own size rather than the stream's doubled one, so
  // the whole board still reads once it is fitted to the screen
  const isPhone = useIsMobile();
  const [games, setGames] = useState(() => (
    restored ? restoreGames(restored.games, restoredFormat) : [createEmptyGame(0), createEmptyGame(1)]
  ));
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...(restored?.settings || {}) });
  // Every scoring helper reads the rules of the game being scored, so the sheet sets them
  // before anything is drawn from it - a ten-pin sheet gives each frame two balls, a duckpin
  // sheet three
  setGameType(settings.gameType || 'duckpin');
  const [eventName, setEventName] = useState(restored?.eventName || '');
  const [teamNames, setTeamNames] = useState(restored?.teamNames || ['', '', '', '']);
  const [teamWls, setTeamWls] = useState(restored?.teamWls || ['', '', '', '']);
  const [teamHandicaps, setTeamHandicaps] = useState(restored?.teamHandicaps || ['', '', '', '']);
  const [tickerText, setTickerText] = useState(restored?.tickerText || '');
  // Ad reads and other notes that belong to no bowler, each played like an introduction
  const [announcements, setAnnouncements] = useState(restored?.announcements || []);
  // One popup bar per side of the board, so a stat about a bowler on the left and one about a
  // bowler on the right can be read at the same moment
  const [statSlots, setStatSlots] = useState({
    left: { message: '', statId: null, visible: false, token: 0 },
    right: { message: '', statId: null, visible: false, token: 0 }
  });
  const [introMessage, setIntroMessage] = useState('');
  const [introToken, setIntroToken] = useState(0);
  const [showIntro, setShowIntro] = useState(false);

  const [visibleFrameStart, setVisibleFrameStart] = useState(restored?.visibleFrameStart || 0);

  // Everything on the desk is written down a moment after it changes - the scores, the names, the
  // teams, the handicaps, the format, the ticker and the whole look - so nothing typed is lost if
  // the page has to redraw itself
  useEffect(() => {
    if (sessionKey) return undefined;
    const timer = setTimeout(() => saveDesk({
      matchFormat,
      games,
      settings,
      eventName,
      teamNames,
      teamWls,
      teamHandicaps,
      tickerText,
      announcements,
      visibleFrameStart
    }), 400);
    return () => clearTimeout(timer);
  }, [
    sessionKey, matchFormat, games, settings, eventName, teamNames, teamWls, teamHandicaps,
    tickerText, announcements, visibleFrameStart
  ]);

  // The width the broadcast board really covers, so the panels under it end where the board
  // ends instead of each running a different length across the page
  const [boardWidth, setBoardWidth] = useState(0);
  const handleBoardResize = useCallback(({ width }) => {
    setBoardWidth(Math.round(width));
  }, []);
  // Everything under the board takes the board's own width and sits centred on the page, so the
  // space either side of the stack is the same
  const columnStyle = boardWidth
    ? { width: `${boardWidth}px`, maxWidth: '100%', marginLeft: 'auto', marginRight: 'auto' }
    : undefined;

  // Whoever is on the approach right now - one bowler per match, or both when a match bowls
  // side by side
  const upGameIndexes = useMemo(
    () => getUpGameIndexes(
      games,
      matchFormat,
      settings.bowlingStyle,
      settings.simultaneousPlay,
      settings.pairsInUse
    ),
    [games, matchFormat, settings.bowlingStyle, settings.simultaneousPlay, settings.pairsInUse]
  );

  const visibleFrameCount = settings.visibleFrameCount || 5;

  const visibleFrames = useMemo(
    () => getVisibleFrames(visibleFrameStart, visibleFrameCount),
    [visibleFrameStart, visibleFrameCount]
  );

  const handleFormatChange = (format) => {
    setMatchFormat(format);
    setSettings((prev) => {
      const next = { ...prev };
      // Four bowlers are two matches running at once: a lane pair each, trading frames like a 1v1
      if (format === '1v1v1v1') {
        next.simultaneousPlay = false;
        next.bowlingStyle = 'tournament';
        next.pairsInUse = 2;
      }
      // Eight bowlers bowl side by side, so both halves of a pair step up together
      if (format === '1v1v1v1v1v1v1v1') next.simultaneousPlay = true;
      // A single match goes back to trading lanes: tournament order, one pair, no side by side
      if (format === '1v1') {
        next.simultaneousPlay = false;
        next.bowlingStyle = 'tournament';
      }
      // The eight bowler and four team formats always have two pairs on the floor
      if (format === '1v1v1v1v1v1v1v1' || format === '2v2v2v2') next.pairsInUse = 2;
      // A single team match bowls on one pair
      if (format === '2v2' || format === '3v3' || format === '4v4') next.pairsInUse = 1;
      return next;
    });
    const numGames = MATCH_FORMATS[format].games;
    const newGames = Array(numGames).fill(null).map((_, i) => 
      games[i] || createEmptyGame(i)
    );
    setGames(newGames);
  };

  // Duckpins and ten-pins are scored the same way but a frame is given a different number of
  // balls, so a sheet scored in one cannot be read as the other - the switch clears the scores
  // and keeps the bowlers, the teams and the look
  const handleGameTypeChange = (type) => {
    if (type === (settings.gameType || 'duckpin')) return;
    const scored = games.some((game) => game.players.some((player) => (
      (player.frames || []).some((frame) => (frame || []).length > 0)
    )));
    if (scored && !window.confirm(
      `Switch to ${GAME_TYPES[type].label}? Every score on the sheet is cleared.`
    )) return;
    setSettings((prev) => ({ ...prev, gameType: type }));
    clearAllScores();
  };

  // One lane pair puts a single bowler on each lane, so the tournament order never plays out - the
  // styles that trade two frames at a time need two pairs
  useEffect(() => {
    const maxPairs = getPairCount(matchFormat);
    // A format that only has one pair on the floor always bowls one pair
    if (!TEAM_LAYOUTS[matchFormat] && maxPairs <= 1 && Number(settings.pairsInUse) !== 1) {
      setSettings((prev) => ({ ...prev, pairsInUse: 1 }));
      return;
    }
    const pairs = TEAM_LAYOUTS[matchFormat]
      ? maxPairs
      : Math.min(maxPairs, Math.max(1, Number(settings.pairsInUse) || 2));
    if (matchFormat !== '1v1' && pairs <= 1) {
      setSettings((prev) => (prev.bowlingStyle === 'regular' ? prev : { ...prev, bowlingStyle: 'regular' }));
    }
  }, [matchFormat, settings.pairsInUse]);

  // Dragging one row of the score input onto another swaps the two bowlers - name, W-L, handicap
  // and every frame of the score move across together
  const swapGames = (fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;
    setGames((prev) => {
      const next = [...prev];
      [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
      return next;
    });
  };

  // Dragging a team strip onto another swaps the two teams whole - details and bowlers alike
  const swapTeams = (fromIndex, toIndex) => {
    if (fromIndex === toIndex) return;
    const swapEntries = (list) => {
      const next = [...list];
      [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
      return next;
    };
    setTeamNames((prev) => swapEntries(prev));
    setTeamWls((prev) => swapEntries(prev));
    setTeamHandicaps((prev) => swapEntries(prev));

    const layout = TEAM_LAYOUTS[matchFormat];
    if (!layout) return;
    const fromGames = layout[fromIndex] || [];
    const toGames = layout[toIndex] || [];
    setGames((prev) => {
      const next = [...prev];
      fromGames.forEach((gi, i) => { if (toGames[i] !== undefined) next[toGames[i]] = prev[gi]; });
      toGames.forEach((gi, i) => { if (fromGames[i] !== undefined) next[fromGames[i]] = prev[gi]; });
      return next;
    });
  };

  // Clicking an arrow flips the lane its own pair opens on, and only that pair - the other pair
  // on the floor keeps the lane it was already using
  const flipLaneStart = (pairIndex = 0) => {
    setSettings((prev) => {
      const current = prev.laneSideStarts?.[pairIndex]
        || (prev.laneSideStart === 'right' ? 'right' : 'left');
      return {
        ...prev,
        laneSideStarts: { ...(prev.laneSideStarts || {}), [pairIndex]: current === 'right' ? 'left' : 'right' }
      };
    });
  };

  const clearAllScores = () => {
    const newGames = games.map(game => ({
      ...game,
      players: game.players.map(player => ({
        ...player,
        frames: Array(10).fill(null).map(() => [])
      }))
    }));
    setGames(newGames);
    setVisibleFrameStart(0);
  };

  const activeGameCount = MATCH_FORMATS[matchFormat].games;

  // Scores, handicaps, bowler names and team names all at once
  const clearEverything = () => {
    setGames(games.map((game, index) => ({
      players: game.players.map(() => createEmptyPlayer(index))
    })));
    setTeamNames(['', '', '', '']);
    setTeamWls(['', '', '', '']);
    setTeamHandicaps(['', '', '', '']);
    // Everything on the desk, including the wording typed around the scores
    setEventName('');
    setTickerText('');
    setAnnouncements([]);
    setVisibleFrameStart(0);
    hideAllStats();
    setShowIntro(false);
  };

  // Scores and bowler names, so the next game starts blank with the same teams and handicaps
  const clearScoresAndNames = () => {
    setGames(games.map((game) => ({
      players: game.players.map(() => ({ ...createEmptyPlayer(0), name: '' }))
    })));
    setVisibleFrameStart(0);
    hideAllStats();
    setShowIntro(false);
  };

  // Everything the stat panel and the suggestions need, read once per change
  const matchModel = useMemo(
    () => buildMatchModel({ games, matchFormat, teamNames, teamHandicaps }),
    [games, matchFormat, teamNames, teamHandicaps]
  );

  // Who threw the ball that has just landed. The lead only ever changes hands on a ball, so
  // the stat needs to know which one it was - read against the sheet as it stood before it
  const previousBallsRef = useRef(null);
  const lastBowlerKey = useMemo(() => {
    const previous = previousBallsRef.current;
    if (!previous) return null;
    const thrown = matchModel.bowlers.find((bowler) => bowler.ballsBowled > (previous[bowler.key] || 0));
    return thrown ? thrown.key : null;
  }, [matchModel]);

  useEffect(() => {
    previousBallsRef.current = Object.fromEntries(
      matchModel.bowlers.map((bowler) => [bowler.key, bowler.ballsBowled])
    );
  }, [matchModel]);

  // What the board said before the ball that has just landed - the settled frames plus the ten
  // a mark still waiting puts up, handicap included. Read off the sheet itself rather than
  // guessed from it, so a lead is only ever called on the ball that really took it
  const previousBoardsRef = useRef(null);
  const previousBoards = useMemo(() => previousBoardsRef.current, [matchModel]);

  useEffect(() => {
    previousBoardsRef.current = Object.fromEntries(
      matchModel.bowlers.map((bowler) => [
        bowler.key,
        boardTotal(bowler.frames || []) + (bowler.handicap || 0)
      ])
    );
  }, [matchModel]);

  // The lead change is read straight off the sheet, so it is never missed by a render.
  // The wording version is a dependency so an edited stat is re-said straight away
  const wordingVersion = useWordingVersion();
  const recommendations = useMemo(
    () => getRecommendedStats(matchModel, {
      totalsAutoPlay: settings.totalsAutoPlay,
      lastBowlerKey,
      previousBoards
    }),
    [matchModel, wordingVersion, settings.totalsAutoPlay, lastBowlerKey, previousBoards]
  );

  // Which bar a stat belongs in - the side of the board its bowler stands on. A stat about a
  // whole team or the match goes to whichever side is free, so the two can play at once
  const sideForStat = (owners = []) => {
    if (matchFormat !== '1v1') {
      const index = owners
        .map((key) => matchModel.bowlers.find((bowler) => bowler.key === key)?.gameIndex)
        .find((gameIndex) => gameIndex !== undefined);
      if (index !== undefined) return index < games.length / 2 ? 'left' : 'right';
    }
    return statSlots.left.visible && !statSlots.right.visible ? 'right' : 'left';
  };

  const showStat = (message, owners, statId = null) => {
    if (!message) return;
    const side = sideForStat(owners);
    setStatSlots((prev) => ({
      ...prev,
      [side]: { message, statId, visible: true, token: prev[side].token + 1 }
    }));
  };

  // A stat on a bar keeps reading the board as it stands - a wording that has moved on since
  // it was said is re-read from the suggestions, so the figure on screen always matches the
  // one in the panel. A stat that is no longer on offer is left where it is and simply
  // replaced when the next one is said, rather than leaving the bar empty
  useEffect(() => {
    const live = new Map(recommendations.map((rec) => [rec.id, rec.message]));
    setStatSlots((prev) => {
      let changed = false;
      const next = { ...prev };
      ['left', 'right'].forEach((side) => {
        const slot = prev[side];
        if (!slot.visible || !slot.statId || !live.has(slot.statId)) return;
        if (live.get(slot.statId) !== slot.message) {
          next[side] = { ...slot, message: live.get(slot.statId) };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [recommendations]);

  const hideStat = (side) => {
    setStatSlots((prev) => ({ ...prev, [side]: { ...prev[side], visible: false } }));
  };

  const hideAllStats = () => {
    setStatSlots((prev) => ({
      left: { ...prev.left, visible: false },
      right: { ...prev.right, visible: false }
    }));
  };

  // Auto-showing the best stat, so nobody has to hunt for one between balls
  const autoStatRef = useRef({
    frames: 0,
    balls: 0,
    used: [],
    // Stats that are only ever said once - a closed family never speaks again this game
    retired: [],
    // The last gap each comparison family was said with, so a widening one can be said again
    gaps: {},
    done: false,
    previousFrames: {},
    previousBalls: {},
    previousDone: {},
    pending: null,
    // Results still to be read from the same moment - two matches can end together
    queue: [],
    showing: false
  });

  // A game picked up from another phone is already under way - nothing on that sheet has just
  // been bowled, so the run starts from where the game actually stands
  const skipAutoStat = useRef(Boolean(restored?.games?.length));

  useEffect(() => {
    if (!settings.autoStatEnabled) return;
    const run = autoStatRef.current;

    // Who just bowled - a stat is only ever about the bowler it happened to
    const justFinished = new Set();
    const justBowled = new Set();
    matchModel.bowlers.forEach((bowler) => {
      if ((run.previousFrames[bowler.key] || 0) !== bowler.framesEntered) justFinished.add(bowler.key);
      if ((run.previousBalls[bowler.key] || 0) !== bowler.ballsBowled) justBowled.add(bowler.key);
      // The last ball of a game lands in a frame that was already counted, so a sheet that
      // just closed counts as finished here too - otherwise a result or a final total waits
      // for somebody else to bowl
      if (bowler.finished && !run.previousDone[bowler.key]) justFinished.add(bowler.key);
    });
    run.previousFrames = Object.fromEntries(matchModel.bowlers.map((bowler) => [bowler.key, bowler.framesEntered]));
    run.previousBalls = Object.fromEntries(matchModel.bowlers.map((bowler) => [bowler.key, bowler.ballsBowled]));
    run.previousDone = Object.fromEntries(matchModel.bowlers.map((bowler) => [bowler.key, bowler.finished]));

    // Whoever is up next, for the stats said as they step on the approach
    const upNext = new Set();
    upGameIndexes.forEach((gameIndex) => {
      const next = matchModel.bowlers.find((bowler) => bowler.gameIndex === gameIndex);
      if (next) upNext.add(next.key);
    });

    [justFinished, justBowled, upNext].forEach((set) => {
      [...set].forEach((key) => {
        const team = matchModel.teams.find((entry) => (entry.players || []).some((player) => player.key === key));
        if (team) set.add(team.key);
      });
    });

    // A game picked up from the streamer's phone is already under way - nothing on that sheet
    // has just been bowled, so the run starts from where the game actually stands
    if (skipAutoStat.current) {
      skipAutoStat.current = false;
      run.frames = matchModel.progress;
      run.balls = matchModel.balls;
      run.done = matchModel.complete;
      return;
    }

    // A fresh sheet - the run starts over
    if (matchModel.progress === 0) {
      run.frames = 0;
      run.balls = 0;
      run.used = [];
      run.retired = [];
      run.gaps = {};
      run.done = false;
      run.pending = null;
      run.queue = [];
      run.showing = false;
      return;
    }

    // A stat every frame, and a handful that are worth a word as a ball lands
    const due = matchModel.progress !== run.frames || matchModel.balls !== run.balls;
    const justComplete = matchModel.complete && !run.done;

    if (due || justComplete) {
      // ignoreTurn lets a stat be said whatever bowler it belongs to - a win condition
      // belongs to the match, not to whoever happens to be on the approach
      const eligible = (rec, ignoreTurn = false) => {
        if (rec.autoShow === false || run.used.includes(rec.id)) return false;
        // A stat that is only ever said once stays said, and one whose family is closed
        // never comes back - the handicap talk ends the moment it is all erased
        if (run.retired.includes(rec.id)) return false;
        if (rec.family && run.retired.includes(rec.family)) return false;
        // A comparison comes back only once its gap has grown by two or more - the same
        // story in a wider window is not news
        if (rec.familyGap != null) {
          const said = run.gaps[rec.family];
          if (said != null && rec.familyGap < said + 2) return false;
        }
        if (ignoreTurn || rec.owners.length === 0) return true;

        const about = (set) => rec.owners.some((key) => set.has(key));
        if (about(justFinished)) return true;
        if (rec.onBall && about(justBowled)) return true;
        return Boolean(rec.onApproach && about(upNext));
      };

      // What a side still needs to win the game is never talked over by a lesser stat -
      // an open frame streak is not the story while the match is still there to win
      const pick = recommendations.find((rec) => rec.topPriority && eligible(rec, true))
        || recommendations.find((rec) => rec.winCondition && eligible(rec, true))
        || recommendations.find((rec) => eligible(rec));

      // Every match that ends gets its own word, even when two of them end on the same ball
      const alsoResults = pick
        ? recommendations.filter(
          (rec) => (rec.result || rec.finalTotal) && rec.id !== pick.id && eligible(rec, true)
        )
        : [];

      // A ball that lands while a stat is still waiting takes it with it - the moment that
      // has just gone is the one worth saying, so a "1" on its way to "10" never keeps the
      // "1", and a stat whose numbers have moved on is never left waiting on a message that
      // no longer exists
      // A stat belongs to the moment it was said in - once the sheet has moved on, a message
      // still on screen is talking about a score that no longer exists, so it goes before
      // the new moment's stat takes its place
      if (run.showing) hideAllStats();

      run.frames = matchModel.progress;
      run.balls = matchModel.balls;
      run.done = matchModel.complete;
      run.pending = pick || null;
      const queued = [...run.queue, ...alsoResults.map((rec) => rec.id)];
      run.queue = queued.filter((id, index) => queued.indexOf(id) === index);
      run.showing = false;
    }

    // A stat picked a moment ago is read again from what is on offer now, so a message whose
    // moment has gone is never the one that gets said
    if (run.pending) {
      run.pending = recommendations.find((entry) => entry.id === run.pending.id) || null;
    }

    // Nothing worth saying about the bowler who just bowled - stay quiet rather than talk
    // about a different bowler or team
    if (!run.pending) return;

    // Half a second of quiet first, so a "1" on its way to "10" lands before it shows
    const timer = setTimeout(() => {
      const rec = run.pending;
      run.pending = null;
      if (!rec) return;
      // A stat is only spent once it has really been said - a moment that was replaced
      // before it showed is still there to be said at the next one
      run.used = [...run.used.slice(-9), rec.id, ...run.queue];
      if (rec.once) run.retired = [...run.retired, rec.id];
      if (rec.closesFamily && rec.family) run.retired = [...run.retired, rec.family];
      if (rec.familyGap != null) run.gaps = { ...run.gaps, [rec.family]: rec.familyGap };
      showStat(rec.message, rec.owners, rec.id);
      run.showing = true;
    }, 600);
    return () => clearTimeout(timer);
  }, [matchModel, recommendations, upGameIndexes, settings.autoStatEnabled]);

  // A fresh token each press, so the same introduction can be played twice in a row
  const playIntro = (text, name) => {
    const message = (text || '').trim();
    if (!message) return;
    // The bowler is always named at the front, however the note was typed
    const who = (name || '').trim();
    setIntroMessage(who ? `${who}: ${message}` : message);
    setIntroToken((token) => token + 1);
    setShowIntro(true);
  };

  // The desk's own announcements - an ad read or a note that belongs to nobody on the sheet
  const addAnnouncement = () => setAnnouncements((list) => [
    ...list,
    { id: `announcement-${Date.now()}-${list.length}`, text: '' }
  ]);

  const setAnnouncementText = (id, text) => setAnnouncements((list) => (
    list.map((line) => (line.id === id ? { ...line, text } : line))
  ));

  const removeAnnouncement = (id) => setAnnouncements((list) => list.filter((line) => line.id !== id));

  // When a stat or an introduction rides the ticker it has no bar of its own to time it
  const onTickerDuration = (settings.statPopupDuration || 5) * 1000;

  useEffect(() => {
    if (!settings.statOnTicker) return undefined;
    const timers = ['left', 'right']
      .filter((side) => statSlots[side].visible)
      .map((side) => setTimeout(() => hideStat(side), onTickerDuration));
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [
    settings.statOnTicker,
    statSlots.left.visible,
    statSlots.right.visible,
    statSlots.left.token,
    statSlots.right.token,
    onTickerDuration
  ]);

  // A match result still waiting is read as soon as the bar it belongs in is free - the other
  // side carries on with its own stat in the meantime
  useEffect(() => {
    const run = autoStatRef.current;
    // Nothing has been read from this moment yet - the stat itself is still on its way
    if (!run.showing || !run.queue.length) return;

    const [next, ...rest] = run.queue;
    const rec = recommendations.find((entry) => entry.id === next);
    if (!rec) {
      run.queue = rest;
      return;
    }
    // Riding the ticker there is only one line, so a stat waits for the whole ticker to clear;
    // in a bar of its own it only waits for the side it belongs to
    const busy = settings.statOnTicker
      ? statSlots.left.visible || statSlots.right.visible
      : statSlots[sideForStat(rec.owners)].visible;
    if (busy) return;

    run.queue = rest;
    showStat(rec.message, rec.owners, rec.id);
  }, [statSlots, recommendations, settings.statOnTicker]);

  useEffect(() => {
    if (!settings.introOnTicker || !showIntro) return undefined;
    const timer = setTimeout(() => setShowIntro(false), onTickerDuration);
    return () => clearTimeout(timer);
  }, [settings.introOnTicker, showIntro, introToken, onTickerDuration]);

  /* -------------------------- mobile live broadcast -------------------------- */
  // This device's permanent broadcast key. Made once and kept, so the browser source in
  // Streamlabs is added a single time and never replaced between games.
  const [liveKey, setLiveKey] = useState(sessionKey || null);
  const [liveReady, setLiveReady] = useState(!sessionKey);
  // Set the first time the board reaches the broadcast, so the panel can say how long it has
  // been live
  const [publishedAt, setPublishedAt] = useState(null);

  useEffect(() => {
    if (sessionKey) return undefined;
    let alive = true;
    getLiveKey().then((key) => { if (alive) setLiveKey(key); });
    return () => { alive = false; };
  }, [sessionKey]);

  // Everything a second phone needs to draw this board and carry on scoring it
  const snapshot = useMemo(() => ({
    matchFormat,
    games,
    settings,
    eventName,
    teamNames,
    teamWls,
    teamHandicaps,
    tickerText,
    statSlots,
    introMessage,
    introToken,
    showIntro,
    visibleFrameStart
  }), [
    matchFormat, games, settings, eventName, teamNames, teamWls, teamHandicaps,
    tickerText, statSlots, introMessage, introToken, showIntro, visibleFrameStart
  ]);

  const applySnapshot = (state) => {
    if (!state || typeof state !== 'object') return;
    if (state.matchFormat && MATCH_FORMATS[state.matchFormat]) setMatchFormat(state.matchFormat);
    if (Array.isArray(state.games) && state.games.length) setGames(state.games);
    if (state.settings && typeof state.settings === 'object') {
      setSettings({ ...DEFAULT_SETTINGS, ...state.settings });
    }
    if (typeof state.eventName === 'string') setEventName(state.eventName);
    if (Array.isArray(state.teamNames)) setTeamNames(state.teamNames);
    if (Array.isArray(state.teamWls)) setTeamWls(state.teamWls);
    if (Array.isArray(state.teamHandicaps)) setTeamHandicaps(state.teamHandicaps);
    if (typeof state.tickerText === 'string') setTickerText(state.tickerText);
    if (typeof state.visibleFrameStart === 'number') setVisibleFrameStart(state.visibleFrameStart);
    if (state.statSlots) setStatSlots(state.statSlots);
    if (typeof state.introMessage === 'string') setIntroMessage(state.introMessage);
    if (typeof state.introToken === 'number') setIntroToken(state.introToken);
    if (typeof state.showIntro === 'boolean') setShowIntro(state.showIntro);
  };

  // The scorekeeper's phone picks up the game the streamer set up
  useEffect(() => {
    if (!sessionKey) return undefined;
    let alive = true;

    loadLiveSession(sessionKey).then((state) => {
      if (!alive) return;
      if (state) {
        // Nothing already on the sheet was just bowled, so no stat is read out on the way in
        skipAutoStat.current = true;
        applySnapshot(state);
      }
      setLiveReady(true);
    });

    return () => { alive = false; };
  }, [sessionKey]);

  // The scorekeeper's phone runs the whole desk, so it publishes whatever it changed - only the
  // keys it touched, so a change made on the streamer's phone is never undone by the second phone
  const phoneSent = useRef(null);
  useEffect(() => {
    if (!sessionKey || !liveReady) return undefined;
    if (!phoneSent.current) {
      phoneSent.current = snapshot;
      return undefined;
    }
    const patch = {};
    Object.entries(snapshot).forEach(([key, value]) => {
      if (phoneSent.current[key] !== value) patch[key] = value;
    });
    if (!Object.keys(patch).length) return undefined;
    const timer = setTimeout(() => {
      phoneSent.current = snapshot;
      saveLiveSession(sessionKey, patch, 'scorekeeper');
    }, 350);
    return () => clearTimeout(timer);
  }, [sessionKey, liveReady, snapshot]);

  // The streamer's board is the broadcast. Every change - a ball, a bowler's name, a handicap, a
  // new match format, a colour - is sent on its own a beat after it is made, so the overlay is
  // never waiting for a button to be pressed. The desktop owns the whole snapshot; the
  // scorekeeper phone only sends what it bowls (above), so the two never undo each other.
  useEffect(() => {
    if (sessionKey || !liveKey || !liveReady) return undefined;
    const timer = setTimeout(async () => {
      await saveLiveSession(liveKey, snapshot, 'desktop');
      setPublishedAt((prev) => prev || new Date());
    }, 350);
    return () => clearTimeout(timer);
  }, [sessionKey, liveKey, liveReady, snapshot]);

  // One ball into one box of one frame - the scorecard and the phone's keypad both write here
  const handleRollChange = (gameIndex, playerIndex, frameIndex, rollIndex, value) => {
    const newGames = [...games];
    const game = { ...newGames[gameIndex] };
    const players = [...game.players];
    const player = { ...players[playerIndex] };
    const frames = [...player.frames];
    const frame = [...(frames[frameIndex] || [])];
    frame[rollIndex] = value;
    // A spare always has a ball before it - a box still blank there was a ball that knocked
    // nothing down, so a 0 is written in rather than left empty
    const filled = withSpareZero(frame);
    frames[frameIndex] = filled;
    player.frames = frames;
    players[playerIndex] = player;
    game.players = players;
    newGames[gameIndex] = game;
    setGames(newGames);

    // Auto-advance only once the frame is really over - a fill ball halfway
    // through a frame is not the end of it
    const lastVisibleFrame = visibleFrames[visibleFrames.length - 1];
    if (frameIndex === lastVisibleFrame
      && visibleFrameStart < 10 - visibleFrameCount
      && isFrameDone(filled, frameIndex)) {
      setVisibleFrameStart(prev => Math.min(10 - visibleFrameCount, prev + 1));
    }

    // Auto-retreat when deleting from first visible frame
    const firstVisibleFrame = visibleFrames[0];
    if (frameIndex === firstVisibleFrame && visibleFrameStart > 0 && value === '') {
      const currentFrame = frame;
      const isEmpty = currentFrame.every(r => r === undefined || r === '');
      if (isEmpty) {
        setVisibleFrameStart(prev => Math.max(0, prev - 1));
      }
    }
  };

  // A whole frame at once, for the phone's keypad: one update, so nothing typed is lost
  const handleFrameChange = (gameIndex, playerIndex, frameIndex, rolls) => {
    // A spare always has a ball before it, so a box left blank there is written in as a 0
    const filled = withSpareZero(rolls);
    setGames((prev) => prev.map((game, gi) => (
      gi === gameIndex
        ? {
            ...game,
            players: game.players.map((p, pi) => (
              pi === playerIndex
                ? { ...p, frames: p.frames.map((f, fi) => (fi === frameIndex ? filled : f)) }
                : p
            ))
          }
        : game
    )));

    // The broadcast only draws a window of frames, so the phone steps it along as it closes
    // each one - the same move the desktop makes on its own scorecard
    const lastVisibleFrame = visibleFrames[visibleFrames.length - 1];
    if (frameIndex === lastVisibleFrame
      && visibleFrameStart < 10 - visibleFrameCount
      && isFrameDone(filled, frameIndex)) {
      setVisibleFrameStart(prev => Math.min(10 - visibleFrameCount, prev + 1));
    }
  };

  // Bowler and team details, written the same way wherever they are typed - the desktop sheet
  // and the scorekeeper's phone both call these
  const setPlayerName = (gameIndex, playerIndex, name) => {
    setGames(games.map((game, gi) => (
      gi === gameIndex
        ? { ...game, players: game.players.map((p, pi) => (pi === playerIndex ? { ...p, name } : p)) }
        : game
    )));
  };

  const setPlayerInfo = (gameIndex, playerIndex, info) => {
    const teamMode = Boolean(TEAM_LAYOUTS[matchFormat]);
    setGames(games.map((game, gi) => ({
      ...game,
      players: game.players.map((p, pi) => {
        if (gi === gameIndex && pi === playerIndex) return { ...p, info };
        // A handicap on one bowler means the others bowl off zero
        if (!teamMode && info !== '' && !p.info) return { ...p, info: '0' };
        return p;
      })
    })));
  };

  const setPlayerWl = (gameIndex, playerIndex, wl) => {
    setGames(games.map((game, gi) => ({
      ...game,
      players: game.players.map((p, pi) => (
        gi === gameIndex && pi === playerIndex ? { ...p, wl } : p
      ))
    })));
  };

  const setPlayerIntro = (gameIndex, playerIndex, intro) => {
    setGames(games.map((game, gi) => (
      gi === gameIndex
        ? { ...game, players: game.players.map((p, pi) => (pi === playerIndex ? { ...p, intro } : p)) }
        : game
    )));
  };

  const setTeamName = (index, name) => {
    const next = [...teamNames];
    next[index] = name;
    setTeamNames(next);
  };

  const setTeamWl = (index, wl) => {
    const next = [...teamWls];
    next[index] = wl;
    setTeamWls(next);
  };

  const setTeamHandicap = (index, value) => {
    const next = [...teamHandicaps];
    next[index] = value;
    setTeamHandicaps(next);
  };

  // The scorekeeper's phone: the same desk, laid out for one hand
  if (mobile) {
    if (!liveReady) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
        </div>
      );
    }

    return (
      <MobileScoreView
        games={games}
        matchFormat={matchFormat}
        settings={settings}
        eventName={eventName}
        teamNames={teamNames}
        teamWls={teamWls}
        teamHandicaps={teamHandicaps}
        tickerText={tickerText}
        upGameIndexes={upGameIndexes}
        visibleFrameStart={visibleFrameStart}
        matchModel={matchModel}
        recommendations={recommendations}
        onFrameChange={handleFrameChange}
        onFlipLane={flipLaneStart}
        onNameChange={setPlayerName}
        onInfoChange={setPlayerInfo}
        onWlChange={setPlayerWl}
        onIntroChange={setPlayerIntro}
        onPlayIntro={playIntro}
        onTeamNameChange={setTeamName}
        onTeamWlChange={setTeamWl}
        onTeamHandicapChange={setTeamHandicap}
        onSettingsChange={setSettings}
        onFormatChange={handleFormatChange}
        gameType={settings.gameType || 'duckpin'}
        onGameTypeChange={handleGameTypeChange}
        onEventNameChange={setEventName}
        onTickerTextChange={setTickerText}
        onClearScores={clearAllScores}
        onClearScoresAndNames={clearScoresAndNames}
        onClearEverything={clearEverything}
        onShowStat={showStat}
      />
    );
  }

  return (
    <div 
      className="min-h-screen transition-colors duration-300"
      style={{ 
        backgroundColor: settings.pageBackgroundColor || '#e2e8f0',
        fontFamily: settings.fontFamily 
      }}
    >
      {/* Header */}
      <header 
        className="sticky top-0 z-40 backdrop-blur-lg border-b bg-white"
        style={{ 
          borderColor: '#e2e8f0',
          // A phone's status bar sits over the top of the page, so the bar keeps clear of it
          paddingTop: 'env(safe-area-inset-top)'
        }}
      >
        <div className="max-w-7xl mx-auto px-3 pt-2 pb-1 sm:py-1">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 flex-wrap">
              {/* The whole bar is one scaled block, laid out in two rows - whatever the user
                  pinned on top, the match controls under it - so every button is the same size
                  and the rows shrink together in a split screen instead of one part outrunning
                  the other */}
              <FitScale mode="width" maxScale={1} center={false} className="w-full">
                <div className="flex flex-col items-start gap-1">
                  {settings.pinnedSettings?.length > 0 && (
                    <div className="relative z-10">
                      <PinnedSettingsBar settings={settings} onSettingsChange={setSettings} />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    {/* Match Format */}
                    <Select value={matchFormat} onValueChange={handleFormatChange}>
                      <SelectTrigger className="w-24 h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(MATCH_FORMATS).map(([key, val]) => (
                          <SelectItem key={key} value={key}>{val.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Duckpins or ten-pins - the sheet scores whichever is chosen */}
                    <Select
                      value={settings.gameType || 'duckpin'}
                      onValueChange={handleGameTypeChange}
                    >
                      <SelectTrigger className="w-24 h-7 text-xs" title="Game type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GAME_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      onClick={clearAllScores}
                      variant="outline"
                      size="sm"
                      title="Clear Scores"
                      className="h-7 px-2 text-xs"
                    >
                      Clear Scores
                    </Button>

                    <Button
                      onClick={clearScoresAndNames}
                      variant="outline"
                      size="sm"
                      title="Clear scores and bowler names, keeping the teams"
                      className="h-7 px-2 text-xs"
                    >
                      Clear Scores + Names
                    </Button>

                    <Button
                      onClick={clearEverything}
                      variant="outline"
                      size="sm"
                      title="Clear scores, HDCP and names"
                      className="h-7 px-2 text-xs"
                    >
                      Clear All
                    </Button>

                    {/* Mobile Live Broadcast - the permanent overlay URL and the scorekeeper's code */}
                    <Sheet>
                      <SheetTrigger asChild>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs gap-1">
                          <Radio className="w-3.5 h-3.5" />
                          Mobile Live
                        </Button>
                      </SheetTrigger>
                      <SheetContent className="overflow-y-auto">
                        <LiveBroadcastPanel liveKey={liveKey} publishedAt={publishedAt} />
                      </SheetContent>
                    </Sheet>

                    <Sheet>
                      <SheetTrigger asChild>
                        <Button
                          variant="default"
                          size="sm"
                          className="h-7 w-7 p-0"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </Button>
                      </SheetTrigger>
                      <SheetContent className="overflow-y-auto">
                        <CustomizationPanel settings={settings} onSettingsChange={setSettings} matchFormat={matchFormat} />
                      </SheetContent>
                    </Sheet>
                  </div>
                </div>
              </FitScale>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-2 py-1">
        {/* Ticker text entry - kept above the broadcast so it never sits where the stat popup lands */}
        <div className="mb-6" style={columnStyle}>
          <Input
            value={tickerText}
            onChange={(e) => setTickerText(e.target.value)}
            placeholder="Enter ticker text (high scores, updates, announcements...)"
            className="w-full h-7 text-xs"
          />
        </div>

        {/* The broadcast itself - the same board the live overlay draws, so the streamer
            always sees what goes out. On a phone it is scaled down to the screen's width, so
            the far frames are never cut off. */}
        {/* Grows into the width the page has as well as shrinking to it, so the board and the
            panels under it use the whole screen instead of sitting in a narrow column */}
        {/* Each section carries its own catch, so a piece that stops drawing blanks on its own
            and draws itself again a moment later instead of taking the whole desk down with it */}
        <ErrorBoundary resetKey={games} retryAfter={800}>
          <FitScale mode="width" maxScale={2} onResize={handleBoardResize}>
            <BroadcastBoard
              games={games}
              matchFormat={matchFormat}
              scale={isPhone ? 1 : null}
              settings={settings}
              eventName={eventName}
              tickerText={tickerText}
              teamNames={teamNames}
              teamWls={teamWls}
              teamHandicaps={teamHandicaps}
              upGameIndexes={upGameIndexes}
              statSlots={statSlots}
              introMessage={introMessage}
              introToken={introToken}
              showIntro={showIntro}
              visibleFrameStart={visibleFrameStart}
              onFlipLaneStart={flipLaneStart}
              onHideStat={hideStat}
              onHideIntro={() => setShowIntro(false)}
            />
          </FitScale>
        </ErrorBoundary>

        {/* Stats Control Panel - with a popup riding the locked ticker the two panels need
            room between them, or the ticker looks glued to the stats */}
        <div
          className={`p-2 bg-white rounded-lg border border-slate-200 ${
            settings.lockTickerToBottom && (settings.statOnTicker || settings.introOnTicker) ? 'mt-3' : 'mt-1'
          }`}
          style={columnStyle}
        >
          <ErrorBoundary resetKey={recommendations} retryAfter={800}>
            <StatsControlPanel
              model={matchModel}
              recommendations={recommendations}
              onShowStat={showStat}
            />
          </ErrorBoundary>
        </div>

        {/* Input Panel - Bottom. Drawn at the sheet's full width and shrunk to whatever room it
            has, the same way the broadcast is, so all ten frames stay side by side on screen
            instead of sliding into a scroll bar in a split screen */}
        <div className="mt-1" style={columnStyle}>
          <ErrorBoundary resetKey={games} retryAfter={800}>
            <FitScale mode="width" maxScale={1}>
              <div style={{ width: `${Math.max(INPUT_SHEET_WIDTH, boardWidth)}px` }}>
                <InputPanel
                  games={games}
                  matchFormat={matchFormat}
                  onNameChange={setPlayerName}
                  onInfoChange={setPlayerInfo}
                  onWlChange={setPlayerWl}
                  onRollChange={handleRollChange}
                  visibleFrames={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]}
                  settings={settings}
                  teamNames={teamNames}
                  teamWls={teamWls}
                  teamHandicaps={teamHandicaps}
                  eventName={eventName}
                  onEventNameChange={setEventName}
                  onSwapGames={swapGames}
                  onSwapTeams={swapTeams}
                  onTeamNameChange={setTeamName}
                  onTeamWlChange={setTeamWl}
                  onTeamHandicapChange={setTeamHandicap}
                />
              </div>
            </FitScale>
          </ErrorBoundary>
        </div>

        {/* Whatever the broadcaster wants said that belongs to no bowler - an ad read or a note */}
        <div className="mt-1" style={columnStyle}>
          <AnnouncementInputs
            announcements={announcements}
            onAdd={addAnnouncement}
            onChange={setAnnouncementText}
            onRemove={removeAnnouncement}
            onPlay={(text) => playIntro(text)}
          />
        </div>

        {/* Introductions - one per named bowler, played on the bar above */}
        <div className="mt-1" style={columnStyle}>
          <ErrorBoundary resetKey={games} retryAfter={800}>
            <BowlerIntroInputs
              games={games}
              gameCount={activeGameCount}
              onIntroChange={setPlayerIntro}
              onPlay={playIntro}
            />
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
