/**
 * Light/dark theme for the whole page: follows the system until the user picks a theme, remembers
 * the choice and never flashes the wrong one. No dependencies.
 *
 * - `themeScript()` returns the inline script for <head>, which sets the theme before first paint.
 * - `initTheme()` runs later, from the app, and handles changes.
 */

const DEFAULT_KEY = 'misty-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Self-contained on purpose: `themeScript()` turns it into text, so it cannot use anything from
 * this module.
 *
 * `forced`: Chromium browsers can darken light pages on their own. They recolor text and surfaces
 * but not images or canvases, which leaves light text on a light backdrop. A page opts out with
 * `color-scheme: only light` (tokens.css does), and the probe tells whether the browser honors it:
 * if not, white comes out dark. The dark theme is then the only readable one.
 * A light color other than white is just a page color picked in the browser's settings.
 *
 * Samsung Internet is not covered: its own dark mode ignores `color-scheme` and still reports white,
 * so a page cannot tell (checked on version 31).
 * @param {string} storageKey
 * @returns {{ theme: 'light' | 'dark', forced: boolean }}
 */
function resolveTheme(storageKey) {
  const probe = document.createElement('div');
  probe.style.cssText = 'display: none; color-scheme: only light; background-color: canvas';
  document.head.append(probe);
  const canvas = getComputedStyle(probe).backgroundColor;
  probe.remove();
  // A browser that does not know the `canvas` color leaves the background transparent. In high contrast
  // mode the system picks that color, which says nothing about the page being darkened.
  const forced =
    /^rgb\(/.test(canvas) &&
    canvas.match(/\d+/g).every((channel) => Number(channel) < 128) &&
    !matchMedia('(forced-colors: active)').matches;

  let saved = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    // Storage blocked: the choice just does not persist.
  }
  if (forced) return { theme: 'dark', forced };
  if (saved === 'light' || saved === 'dark') return { theme: saved, forced };
  return { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', forced };
}

/**
 * Code for an inline `<script>` in <head>. It sets `data-theme` on <html> before the first paint.
 * @param {{ storageKey?: string }} [options] - use the same key in `initTheme()`
 * @returns {string}
 */
export function themeScript({ storageKey = DEFAULT_KEY } = {}) {
  // `<` is escaped so that no key can close the <script> it is written in.
  const key = JSON.stringify(storageKey).replace(/</g, '\\u003c');
  return `document.documentElement.dataset.theme=(${resolveTheme})(${key}).theme;`;
}

/**
 * @typedef {object} ThemeController
 * @property {'light' | 'dark'} theme - the theme in use
 * @property {boolean} forced - the browser darkens the page by itself, so the theme stays dark.
 *   Hide the theme switch when this is true: it would do nothing.
 * @property {(theme: 'light' | 'dark') => void} set - applies a theme and remembers it
 * @property {() => void} toggle - switches to the other theme and remembers it
 * @property {() => void} followSystem - forgets the choice and goes back to the system's theme
 */

/**
 * @param {object} [options]
 * @param {string} [options.storageKey] - localStorage key, default `misty-theme`
 * @param {(theme: 'light' | 'dark') => void} [options.onChange] - runs after each change
 * @param {(change: () => void) => void} [options.around] - wraps each change, e.g. to keep the
 *   scroll position or to start a view transition. It must call `change()`.
 * @returns {Readonly<ThemeController>}
 */
export function initTheme({ storageKey = DEFAULT_KEY, onChange, around = (change) => change() } = {}) {
  const root = document.documentElement;
  const { theme: initial, forced } = resolveTheme(storageKey);

  /** @param {(storage: Storage) => void} write */
  const store = (write) => {
    try {
      write(localStorage);
    } catch {
      // Storage blocked: the choice just does not persist.
    }
  };

  /** @returns {'light' | 'dark'} */
  const current = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

  /** @param {'light' | 'dark'} theme */
  const apply = (theme) => {
    if (root.dataset.theme === theme) return;
    around(() => {
      root.dataset.theme = theme;
      onChange?.(theme);
    });
  };

  const applyStored = () => apply(resolveTheme(storageKey).theme);

  root.dataset.theme = initial; // already set when the page uses themeScript()
  // A saved choice wins over the system, so this only has effect until the user picks a theme.
  matchMedia(DARK_QUERY).addEventListener('change', applyStored);

  /** @param {'light' | 'dark'} theme */
  const set = (theme) => {
    if (forced) return;
    store((storage) => storage.setItem(storageKey, theme));
    apply(theme);
  };

  return {
    get theme() {
      return current();
    },
    forced,
    set,
    toggle: () => set(current() === 'dark' ? 'light' : 'dark'),
    followSystem() {
      store((storage) => storage.removeItem(storageKey));
      applyStored();
    },
  };
}
