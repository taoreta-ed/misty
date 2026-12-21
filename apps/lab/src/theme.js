/** Light/dark switch. The initial value is set by the inline script in index.html. */

import { onLanguageChange, setText } from './i18n.js';

const STORAGE_KEY = 'misty-lab-theme';

const readSaved = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked: the choice just does not persist
  }
};

const save = (theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* see readSaved */
  }
};

export function initTheme({ onChange, around = (change) => change() } = {}) {
  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const buttonLabel = document.getElementById('theme-toggle-label');

  function render() {
    setText(buttonLabel, root.dataset.theme === 'dark' ? 'theme.toLight' : 'theme.toDark');
    button.title = buttonLabel.textContent;
  }

  function apply(theme) {
    if (root.dataset.theme === theme) return;
    around(() => {
      root.dataset.theme = theme;
      render();
      onChange?.(theme);
    });
  }

  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save(next);
    apply(next);
  });

  // Follow the system until the user picks a theme.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!readSaved()) apply(e.matches ? 'dark' : 'light');
  });

  onLanguageChange(render);
  render();
}
