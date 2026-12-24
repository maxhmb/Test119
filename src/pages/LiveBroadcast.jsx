import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import BroadcastBoard from '@/components/bowling/BroadcastBoard';
import FitScale from '@/components/bowling/FitScale';
import { getUpGameIndexes } from '@/components/bowling/upNext';
import { DEFAULT_SETTINGS } from '@/components/bowling/defaultSettings';
import { setGameType } from '@/components/bowling/gameRules';
import { loadLiveSession } from '@/lib/liveSession';

// This URL is only ever a browser source: the page itself paints nothing, so the camera picture
// underneath shows through everywhere the scoreboard does not draw. No chroma green and no solid
// backdrop - the source is added to Streamlabs as a transparent overlay.
const POLL_MS = 2500;

const EMPTY_SLOTS = {
  left: { message: '', statId: null, visible: false, token: 0 },
  right: { message: '', statId: null, visible: false, token: 0 }
};

export default function LiveBroadcast() {
  const { key } = useParams();
  const [state, setState] = useState(null);
  const [ready, setReady] = useState(false);
  // A stat or an introduction is hidden on its own once it has been read, without touching
  // the game itself
  const [dismissedStats, setDismissedStats] = useState([]);
  const [dismissedIntro, setDismissedIntro] = useState(null);
  const lastReadRef = useRef('');

  useEffect(() => {
    let alive = true;

    const read = async () => {
      const next = await loadLiveSession(key);
      if (!alive) return;
      if (next) {
        // Only a real change re-renders the board - a poll that found the same game is a no-op
        const signature = JSON.stringify(next);
        if (signature !== lastReadRef.current) {
          lastReadRef.current = signature;
          setState(next);
        }
      }
      setReady(true);
    };

    read();
    const timer = setInterval(read, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [key]);

  // The app's own page paints a background of its own, which on the overlay would be a solid
  // sheet over the camera - so it is cleared for as long as this page is open
  useEffect(() => {
    const layers = [document.documentElement, document.body, document.getElementById('root')]
      .filter(Boolean);
    const before = layers.map((layer) => layer.style.background);
    layers.forEach((layer) => { layer.style.background = 'transparent'; });
    return () => layers.forEach((layer, index) => { layer.style.background = before[index]; });
  }, []);

  const settings = useMemo(
    () => ({
      ...DEFAULT_SETTINGS,
      ...((state && state.settings) || {}),
      // The finished-game wipe would otherwise paint the scoreboard page's own colour as a solid
      // block over the camera - behind the board on the overlay there is nothing at all
      pageBackgroundColor: 'transparent'
    }),
    [state]
  );

  // The overlay draws the game the sheet was scored by, so it reads the same rules it did
  setGameType(settings.gameType || 'duckpin');

  const games = (state && state.games) || [];
  const matchFormat = (state && state.matchFormat) || '1v1';
  const teamNames = (state && state.teamNames) || [];
  const teamWls = (state && state.teamWls) || [];
  const teamHandicaps = (state && state.teamHandicaps) || [];
  const tickerText = (state && state.tickerText) || '';
  const eventName = (state && state.eventName) || '';
  const visibleFrameStart = (state && state.visibleFrameStart) || 0;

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

  const statSlots = useMemo(() => {
    const live = (state && state.statSlots) || EMPTY_SLOTS;
    const keep = (slot) => {
      const base = slot || EMPTY_SLOTS.left;
      const visible = Boolean(base.visible) && !dismissedStats.includes(`${base.token}`);
      return visible ? base : { ...base, visible: false };
    };
    return { left: keep(live.left), right: keep(live.right) };
  }, [state, dismissedStats]);

  const hideStat = (side) => {
    const slot = (state && state.statSlots && state.statSlots[side]) || null;
    if (!slot) return;
    setDismissedStats((prev) => [...prev.slice(-20), `${slot.token}`]);
  };

  const introToken = (state && state.introToken) || 0;
  const showIntro = Boolean(state && state.showIntro) && dismissedIntro !== introToken;

  // Until a game is published the overlay draws nothing at all, so the stream carries only the
  // camera picture
  if (!ready || !state || !games.length) {
    return <div style={{ minHeight: '100vh' }} />;
  }

  return (
    <div style={{ minHeight: '100vh', height: '100vh', overflow: 'hidden' }}>
      <FitScale style={{ width: '100vw', height: '100vh' }}>
        <BroadcastBoard
          games={games}
          matchFormat={matchFormat}
          settings={settings}
          eventName={eventName}
          tickerText={tickerText}
          teamNames={teamNames}
          teamWls={teamWls}
          teamHandicaps={teamHandicaps}
          upGameIndexes={upGameIndexes}
          statSlots={statSlots}
          introMessage={(state && state.introMessage) || ''}
          introToken={introToken}
          showIntro={showIntro}
          visibleFrameStart={visibleFrameStart}
          onHideStat={hideStat}
          onHideIntro={() => setDismissedIntro(introToken)}
        />
      </FitScale>
    </div>
  );
}
