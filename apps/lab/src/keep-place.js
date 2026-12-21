/**
 * Runs a change that reflows the page (theme, language, calibrator) and scrolls so the section
 * being read stays where it was. Browser scroll anchoring is not enough: not every browser has it
 * and it does not cover changes this large, so it is switched off meanwhile.
 */
export function keepPlace(change) {
  const landmarks = [...document.querySelectorAll('.hero, .chapter-head, .showcase-section, .context-grid, .site-footer')];
  // The last landmark that starts above the middle of the screen is the one being read.
  const current = landmarks.filter((el) => el.getBoundingClientRect().top < innerHeight / 2).at(-1) ?? landmarks[0];
  const before = current.getBoundingClientRect().top;
  const restore = () => scrollBy({ top: current.getBoundingClientRect().top - before, behavior: 'instant' });

  document.body.style.overflowAnchor = 'none';
  change();
  restore();
  // Components render right after the change, still before the next paint: correct for them too.
  requestAnimationFrame(() => {
    restore();
    document.body.style.overflowAnchor = '';
  });
}
