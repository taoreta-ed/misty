import { MistyBackdrop } from './components/misty-backdrop.js';

/** Separate from index.js so that pages with their own background do not load the painted scenes. */
if (!customElements.get('misty-backdrop')) customElements.define('misty-backdrop', MistyBackdrop);

export { MistyBackdrop };
