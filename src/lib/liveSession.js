import { base44 } from '@/api/base44Client';

// The streamer's own permanent key. Created once on this device and never replaced, so the
// browser source in Streamlabs is added a single time and keeps working for every game.
const STORAGE_KEY = 'pinpoint.live.key';

// The overlay and scorekeeper links always point at the published app. A phone that scanned a QR
// code made in the editor preview would otherwise be asked to sign in to the owner's preview,
// which is what the second phone must never see.
const PUBLISHED_ORIGIN = 'https://pinpointscoring.base44.app';

export function getPublicOrigin() {
  if (typeof window === 'undefined') return PUBLISHED_ORIGIN;
  // A custom domain stays as it is - it is the streamer's own address
  return window.location.hostname.includes('base44')
    ? PUBLISHED_ORIGIN
    : window.location.origin;
}

const makeKey = () => {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `pp-${random}`;
};

export async function getLiveKey() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    const key = makeKey();
    window.localStorage.setItem(STORAGE_KEY, key);
    return key;
  } catch {
    // Private mode with storage switched off - the key lasts for this visit
    return makeKey();
  }
}

export async function loadLiveSession(key) {
  if (!key) return null;
  try {
    const res = await base44.functions.invoke('liveSession', { action: 'load', key });
    return (res.data && res.data.state) || null;
  } catch {
    // A dropped poll is not an error - the overlay keeps the last board it had
    return null;
  }
}

export async function saveLiveSession(key, state, by = '') {
  if (!key || !state) return null;
  const res = await base44.functions.invoke('liveSession', { action: 'save', key, state, by });
  return res.data || null;
}
