/** Floating calibrator: opens from any [data-open-calibrator] button; Esc or its close button hides it. */

import { keepPlace } from './keep-place.js';

export function initPanel() {
  const panel = document.getElementById('calibrator');
  const launcher = document.getElementById('calibrator-launcher');
  const closeButton = document.getElementById('calibrator-close');
  let opener = null;
  let inLab = false;

  const updateLauncher = () => {
    launcher.hidden = !panel.hidden || !inLab;
  };

  function toggle(open) {
    keepPlace(() => {
      panel.hidden = !open;
      document.body.toggleAttribute('data-calibrating', open); // makes room for the panel (site.css)
    });
    updateLauncher();
  }

  function open(from) {
    opener = from;
    toggle(true);
    closeButton.focus({ preventScroll: true });
  }

  function close() {
    toggle(false);
    // The opener may have scrolled out of view or been hidden: the launcher takes over then.
    const target = opener?.checkVisibility() ? opener : launcher.querySelector('misty-button');
    target.focus({ preventScroll: true });
  }

  document.querySelectorAll('[data-open-calibrator]').forEach((b) => b.addEventListener('click', () => open(b)));
  closeButton.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    // An open menu handles its own Esc.
    if (e.key === 'Escape' && !panel.hidden && !document.querySelector(':popover-open')) close();
  });

  return {
    /** The launcher only shows over the lab, not over the welcome screen. */
    setInLab(value) {
      inLab = value;
      updateLauncher();
    },
  };
}
