/** Buttons with `data-copy` put that text on the clipboard and say so for a moment. */

import { setText } from './i18n.js';

export function initCopyButtons() {
  for (const button of document.querySelectorAll('[data-copy]')) {
    const idle = button.dataset.i18n;
    let timer;
    button.addEventListener('click', async () => {
      let result = 'copy.done';
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
      } catch {
        result = 'copy.failed';
      }
      setText(button, result);
      clearTimeout(timer);
      timer = setTimeout(() => setText(button, idle), 2000);
    });
  }
}
