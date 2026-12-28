// The desk remembers itself. Every score, name, team, handicap, format and look is written down
// a moment after it changes, so a reload - or a piece of the page that had to redraw itself after
// a hiccup - comes back to the same game instead of a blank sheet.
const STORAGE_KEY = 'pinpoint-desk-v1';

export function loadDesk() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return null;
    if (!Array.isArray(saved.games)) return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveDesk(desk) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(desk));
  } catch {
    // A full or blocked store simply means nothing is kept - the desk carries on regardless
  }
}
