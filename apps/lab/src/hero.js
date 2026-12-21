/** The glass window of the welcome screen: drag it from its bar, or move it with the arrow keys. */

const STEP = 24; // px per arrow key press
const GAP = 12; // px kept between the window and the edges of the welcome screen

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function initGlassWindow() {
  const hero = document.querySelector('.hero');
  const nav = document.querySelector('.site-nav');
  const pane = document.getElementById('glass-window');
  const bar = document.getElementById('window-bar');
  const grip = document.getElementById('window-grip');
  const position = { x: 0, y: 0 };

  /** Moves the window as close to (x, y) as the welcome screen allows. */
  function moveTo(x, y) {
    // offset* ignores transforms, so the limits do not depend on where the window is now.
    let left = pane.offsetLeft;
    let top = pane.offsetTop;
    for (let el = pane.offsetParent; el && el !== hero; el = el.offsetParent) {
      left += el.offsetLeft;
      top += el.offsetTop;
    }
    const clamp = (v, min, max) => Math.max(min, Math.min(v, Math.max(min, max)));
    position.x = clamp(x, GAP - left, hero.clientWidth - GAP - pane.offsetWidth - left);
    position.y = clamp(y, nav.offsetTop + nav.offsetHeight + GAP - top, hero.clientHeight - GAP - pane.offsetHeight - top);
    pane.style.transform = position.x || position.y ? `translate(${position.x}px, ${position.y}px)` : '';
  }

  const settle = (x, y) => {
    pane.classList.add('is-settling');
    moveTo(x, y);
  };

  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX - position.x, y: e.clientY - position.y };
    bar.setPointerCapture(e.pointerId);
    pane.classList.remove('is-settling');
    pane.classList.add('is-dragging');
  });
  bar.addEventListener('pointermove', (e) => drag && moveTo(e.clientX - drag.x, e.clientY - drag.y));
  bar.addEventListener('lostpointercapture', () => {
    drag = null;
    pane.classList.remove('is-dragging');
  });
  bar.addEventListener('dblclick', () => settle(0, 0));

  grip.addEventListener('keydown', (e) => {
    const direction = ARROWS[e.key];
    if (!direction) return;
    e.preventDefault(); // the arrows would also scroll the page
    settle(position.x + direction[0] * STEP, position.y + direction[1] * STEP);
  });

  // The welcome screen changes size with the browser window and when the calibrator opens.
  new ResizeObserver(() => moveTo(position.x, position.y)).observe(hero);
}
