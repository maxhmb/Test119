// The wording of every stat popup. A stat keeps its default variations in the catalog;
// anything the user rewrites is saved here and used instead.
import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'pinpointStatWording';

let cache = null;
let version = 0;
const listeners = new Set();

function read() {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    cache = {};
  }
  return cache;
}

function emit() {
  version += 1;
  listeners.forEach((listener) => listener());
}

export function subscribeWording(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getVersion = () => version;

// Re-renders whatever shows wording, so an edit lands straight away
export function useWordingVersion() {
  return useSyncExternalStore(subscribeWording, getVersion, getVersion);
}

// The wording in use for a stat - the user's own list if they saved one
export function getVariants(stat) {
  const saved = read()[stat.id];
  return Array.isArray(saved) && saved.length > 0 ? saved : stat.variants;
}

export function hasCustomWording(statId) {
  return Array.isArray(read()[statId]);
}

export function saveVariants(statId, variants) {
  const clean = variants.map((line) => String(line).trim()).filter(Boolean);
  const next = { ...read() };

  if (clean.length === 0) delete next[statId];
  else next[statId] = clean;

  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emit();
}

export function resetVariants(statId) {
  saveVariants(statId, []);
}

// Everything the user has rewritten, so a preset can carry it
export function getWordingMap() {
  return { ...read() };
}

// Put a saved set of wordings back in one go
export function replaceWording(map = {}) {
  const clean = {};
  Object.entries(map || {}).forEach(([statId, variants]) => {
    if (Array.isArray(variants) && variants.length > 0) clean[statId] = variants;
  });

  cache = clean;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  emit();
}
