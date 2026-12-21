/** Top bar: marks the chapter being read and places the background menu under its button. */

import { paintPreview } from './painted-sky.js';

export function initNav({ onLabChange } = {}) {
  const chapters = [...document.querySelectorAll('.chapter')];
  const links = new Map(chapters.map((c) => [c, document.querySelector(`.nav-chapters a[href="#${c.id}"]`)]));
  const lab = document.getElementById('laboratorio');
  let inLab = null;

  function update() {
    const line = innerHeight * 0.4;
    const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const current = atBottom ? chapters.at(-1) : chapters.filter((c) => c.getBoundingClientRect().top <= line).at(-1);
    for (const [chapter, link] of links) {
      if (chapter === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const nowInLab = lab.getBoundingClientRect().top < innerHeight * 0.6;
    if (nowInLab !== inLab) {
      inLab = nowInLab;
      onLabChange?.(inLab);
    }
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  update();
}

/** Menu with a thumbnail per background. Painted scenes are drawn the first time it opens. */
export function initSceneMenu({ theme }) {
  const button = document.getElementById('scene-button');
  const menu = document.getElementById('scene-menu');
  let paintedTheme = null;

  function paintThumbs() {
    if (paintedTheme === theme) return;
    for (const canvas of menu.querySelectorAll('canvas')) {
      paintPreview(canvas, canvas.closest('[data-scene-btn]').dataset.sceneBtn, theme);
    }
    paintedTheme = theme;
  }

  function place() {
    const anchor = button.getBoundingClientRect();
    const bar = button.closest('.nav-bar').getBoundingClientRect();
    // Under its button, without going past the bar on either side.
    menu.style.left = `${Math.max(bar.left, Math.min(anchor.left, bar.right - menu.offsetWidth))}px`;
    menu.style.top = `${bar.bottom + 8}px`;
  }

  const isOpen = () => menu.matches(':popover-open');
  menu.addEventListener('beforetoggle', (e) => e.newState === 'open' && paintThumbs());
  menu.addEventListener('toggle', () => isOpen() && place());
  addEventListener('resize', () => isOpen() && place());

  return {
    setTheme(next) {
      theme = next;
      if (isOpen()) paintThumbs();
    },
  };
}
