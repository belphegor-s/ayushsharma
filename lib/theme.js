/* One theme preference shared by every control that shows it: 'system', 'light' or 'dark'.
   The inline script in app/layout.js applies it before first paint. */

const STORAGE_KEY = 'theme';
const listeners = new Set();

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export const isDark = () => document.documentElement.dataset.theme === 'dark';

export function readTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(pref) {
  const dark = pref === 'dark' || (pref === 'system' && prefersDark());
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
  // Flush styles so the swap lands with transitions off, then turn them back on.
  window.getComputedStyle(root).getPropertyValue('color');
  requestAnimationFrame(() => root.classList.remove('theme-switching'));
}

export function setTheme(pref) {
  try {
    if (pref === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, pref);
  } catch {}
  applyTheme(pref);
  listeners.forEach((fn) => fn(pref));
}

/* Calls back on a change from this tab or another one. */
export function onThemeChange(fn) {
  const onStorage = (e) => {
    if (e.key !== STORAGE_KEY) return;
    const next = e.newValue || 'system';
    applyTheme(next);
    fn(next);
  };
  listeners.add(fn);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}
