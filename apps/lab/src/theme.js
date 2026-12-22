/** The light/dark button. The theme itself is handled by @misty-ds/tokens/theme. */

import { initTheme } from '@misty-ds/tokens/theme';
import { onLanguageChange, setText } from './i18n.js';
import { THEME_STORAGE_KEY } from './theme-key.js';

export function initThemeButton({ onChange, around } = {}) {
  const button = document.getElementById('theme-toggle');
  const label = document.getElementById('theme-toggle-label');

  function render() {
    setText(label, controller.theme === 'dark' ? 'theme.toLight' : 'theme.toDark');
    button.title = label.textContent;
  }

  const controller = initTheme({
    storageKey: THEME_STORAGE_KEY,
    around,
    onChange(theme) {
      render();
      onChange?.(theme);
    },
  });

  button.hidden = controller.forced;
  button.addEventListener('click', controller.toggle);
  onLanguageChange(render);
  render();
}
