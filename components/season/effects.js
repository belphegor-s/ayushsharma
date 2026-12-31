/* Whether the moving part of a season is on. The visitor's choice in the footer always
   wins; until there is one, it follows the system's reduced motion setting. */
import { useSyncExternalStore } from 'react';

const KEY = 'season';
const listeners = new Set();
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)');
// Holds the choice for this visit if storage is blocked.
let choice = null;

function isOn() {
  try {
    choice = localStorage.getItem(KEY) ?? choice;
  } catch {}
  return choice ? choice === 'on' : !reduced().matches;
}

export function setEffects(on) {
  choice = on ? 'on' : 'off';
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  const query = reduced();
  listeners.add(fn);
  window.addEventListener('storage', fn);
  query.addEventListener('change', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
    query.removeEventListener('change', fn);
  };
}

export const useEffects = () => useSyncExternalStore(subscribe, isOn, () => false);
