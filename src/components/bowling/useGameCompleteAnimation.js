import { useEffect, useRef, useState } from 'react';

const WIPE_MS = 600;

// Runs the finished-game wipe once the game is bowled out - after the wait the user set -
// and switches the broadcast over to the full ten frames
export default function useGameCompleteAnimation({ complete, animation, canReveal, delay = 0 }) {
  const [phase, setPhase] = useState(null);
  const [showAllFrames, setShowAllFrames] = useState(false);
  const playedRef = useRef(false);

  useEffect(() => {
    if (!complete) {
      playedRef.current = false;
      setPhase(null);
      setShowAllFrames(false);
      return;
    }
    if (playedRef.current || animation !== 'erase' || !canReveal) return;
    playedRef.current = true;

    const wait = Math.max(0, delay || 0) * 1000;
    const start = setTimeout(() => setPhase('erase'), wait);
    const covered = setTimeout(() => {
      setShowAllFrames(true);
      setPhase('reveal');
    }, wait + WIPE_MS);
    const done = setTimeout(() => setPhase(null), wait + WIPE_MS * 2);

    return () => {
      clearTimeout(start);
      clearTimeout(covered);
      clearTimeout(done);
    };
  }, [complete, animation, canReveal, delay]);

  return { phase, showAllFrames };
}
