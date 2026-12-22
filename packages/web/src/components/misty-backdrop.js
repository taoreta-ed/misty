import { LitElement, html, css } from 'lit';
import { PAINTERS } from '../backdrop/painted-sky.js';

/**
 * Average color of each scene along its top and bottom edges. They color what no element of the page can
 * reach: the browser bars and the strips behind them on phones.
 * @type {Record<string, Record<'light' | 'dark', { top: string, bottom: string }>>}
 */
const EDGES = {
  milkyway: { light: { top: '#BCC6EE', bottom: '#D5D4F4' }, dark: { top: '#262848', bottom: '#2D2F54' } },
  pixel: { light: { top: '#8FC4F2', bottom: '#97A6DC' }, dark: { top: '#0A0A21', bottom: '#140F30' } },
  sky: { light: { top: '#B0D6FC', bottom: '#C4E5FB' }, dark: { top: '#1A2E54', bottom: '#122445' } },
  meadow: { light: { top: '#C5E5D6', bottom: '#BBCDE9' }, dark: { top: '#1B2D2D', bottom: '#1E2940' } },
  grid: { light: { top: '#DAE0E8', bottom: '#E1E7EF' }, dark: { top: '#131A28', bottom: '#0E1524' } },
  neutral: { light: { top: '#F1F5F9', bottom: '#E2E8F0' }, dark: { top: '#111827', bottom: '#0B1120' } },
};

const DEFAULT_SCENE = 'milkyway';

/** This element and everything that contains it, across shadow roots. */
function* ancestors(el) {
  for (let node = el; node; node = node.parentNode ?? node.host) if (node instanceof Element) yield node;
}

/**
 * Page colors set by the backdrop. A constructed stylesheet keeps the inline style of <html> free,
 * and its bare `html` selector is easy to override from the page.
 *
 * Safari on iOS shows the page behind its bars but clips fixed elements there, so the bars only get the
 * background of <html>. To give each bar the color of its edge, that background is split in two and the
 * split follows the scroll. It stays hidden behind the backdrop, so it only has to be roughly halfway
 * down the window: it moves in steps instead of on every frame.
 */
const pageColor = {
  /** Edge colors of every backdrop on the page. The last one added wins. */
  owners: new Map(),
  edges: null,
  sheet: null,
  meta: null,
  split: null,
  onScroll: null,
  set(owner, edges) {
    this.owners.set(owner, edges);
    if (!this.sheet) {
      this.sheet = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, this.sheet];
      const existing = [...document.querySelectorAll('meta[name="theme-color"]')];
      this.meta = { elements: existing, previous: existing.map((el) => el.content), created: null };
      if (!existing.length) {
        this.meta.created = Object.assign(document.createElement('meta'), { name: 'theme-color' });
        document.head.append(this.meta.created);
        this.meta.elements = [this.meta.created];
      }
      if (CSS.supports('-webkit-touch-callout', 'none')) {
        this.onScroll = () => this.follow();
        addEventListener('scroll', this.onScroll, { passive: true });
        addEventListener('resize', this.onScroll);
      }
    }
    this.apply();
  },
  apply() {
    this.edges = [...this.owners.values()].at(-1);
    this.split = null;
    if (this.onScroll) this.follow();
    else this.sheet.replaceSync(`html { background: ${this.edges.bottom}; }`);
    for (const el of this.meta.elements) el.content = this.edges.top;
  },
  follow() {
    const y = Math.max(0, Math.round(scrollY + innerHeight / 2));
    // Past the end of the page only the plain color shows, so it switches when the end is near.
    const atEnd = scrollY > innerHeight / 2 && scrollY + innerHeight * 1.5 > document.documentElement.scrollHeight;
    if (this.split && this.split.atEnd === atEnd && Math.abs(this.split.y - y) < innerHeight / 5) return;
    this.split = { y, atEnd };
    const { top, bottom } = this.edges;
    this.sheet.replaceSync(
      `html { background: ${atEnd ? bottom : top} linear-gradient(${top} ${y}px, ${bottom} ${y}px); }`,
    );
  },
  release(owner) {
    if (!this.owners.delete(owner)) return;
    if (this.owners.size) return this.apply();
    if (this.onScroll) {
      removeEventListener('scroll', this.onScroll);
      removeEventListener('resize', this.onScroll);
    }
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== this.sheet);
    this.meta.previous.forEach((content, i) => (this.meta.elements[i].content = content));
    this.meta.created?.remove();
    this.edges = this.sheet = this.meta = this.split = this.onScroll = null;
  },
};

/**
 * Ready-made page background, with a day and a night version that follow the nearest `data-theme`.
 * It fills the window behind the page and also colors `<html>` and `<meta name="theme-color">`, so
 * phones do not show white strips around their bars. Static on purpose: animating anything behind
 * the glass would recompute every backdrop blur on each frame.
 * @element misty-backdrop
 * @csspart scene - the painted layer
 */
export class MistyBackdrop extends LitElement {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    scene: { reflect: true },
    contained: { type: Boolean, reflect: true },
    _theme: { state: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    css`
      :host {
        display: block;
        position: fixed;
        top: 0;
        right: 0;
        left: 0;
        /* As tall as the window with the browser bars hidden, so it never falls short under them
           and does not have to be painted again each time they come and go. */
        height: 100vh;
        height: calc(100lvh + env(safe-area-inset-bottom, 0px));
        z-index: -1;
        overflow: hidden;
        pointer-events: none;
      }

      :host([hidden]) { display: none; }

      :host([contained]) {
        position: absolute;
        inset: 0;
        height: auto;
        z-index: auto;
      }

      .scene {
        position: absolute;
        inset: 0;
      }

      @media (prefers-reduced-motion: no-preference) {
        :host(:not([contained])) .scene { transition: background 320ms ease; }
      }

      canvas {
        display: none;
        position: absolute;
        top: 0;
        left: 0;
      }

      :is(.milkyway, .pixel) canvas { display: block; }
      .pixel canvas { image-rendering: pixelated; }

      /* Shown until the canvas is painted */
      .milkyway { background: #A6BEEE; }
      .milkyway.dark { background: #181D3A; }
      .pixel { background: #8FC4F2; }
      .pixel.dark { background: #0A0A20; }

      /* The night versions keep the composition over deep bases. The brightest spot of each one is
         listed in packages/tokens/scripts/check-contrast.mjs; update it if you brighten them. */
      .sky {
        background:
          radial-gradient(circle at 15% 18%, rgba(56, 189, 248, 0.55) 0%, transparent 45%),
          radial-gradient(circle at 82% 20%, rgba(129, 140, 248, 0.45) 0%, transparent 48%),
          radial-gradient(circle at 60% 82%, rgba(14, 165, 233, 0.35) 0%, transparent 50%),
          linear-gradient(135deg, #DBEAFE 0%, #E0F2FE 48%, #EEF2FF 100%);
      }
      .sky.dark {
        background:
          radial-gradient(circle at 15% 18%, rgba(56, 189, 248, 0.28) 0%, transparent 45%),
          radial-gradient(circle at 82% 20%, rgba(99, 102, 241, 0.32) 0%, transparent 48%),
          radial-gradient(circle at 60% 82%, rgba(14, 165, 233, 0.2) 0%, transparent 50%),
          linear-gradient(135deg, #0B1226 0%, #0E1B33 48%, #151433 100%);
      }
      .meadow {
        background:
          radial-gradient(circle at 12% 25%, rgba(20, 184, 166, 0.65) 0%, transparent 42%),
          radial-gradient(circle at 85% 22%, rgba(251, 146, 60, 0.52) 0%, transparent 44%),
          radial-gradient(circle at 48% 85%, rgba(59, 130, 246, 0.55) 0%, transparent 50%),
          linear-gradient(135deg, #CCFBF1 0%, #E0F2FE 55%, #FFEDD5 100%);
      }
      .meadow.dark {
        background:
          radial-gradient(circle at 12% 25%, rgba(20, 184, 166, 0.36) 0%, transparent 42%),
          radial-gradient(circle at 85% 22%, rgba(251, 146, 60, 0.26) 0%, transparent 44%),
          radial-gradient(circle at 48% 85%, rgba(59, 130, 246, 0.3) 0%, transparent 50%),
          linear-gradient(135deg, #0A1F24 0%, #0D1828 55%, #1E1714 100%);
      }
      .grid {
        background-color: #E2E8F0;
        background-image:
          radial-gradient(circle at 22% 30%, rgba(14, 120, 213, 0.45) 0 140px, transparent 141px),
          radial-gradient(circle at 75% 65%, rgba(217, 119, 6, 0.38) 0 180px, transparent 181px),
          linear-gradient(to right, rgba(15, 23, 42, 0.14) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(15, 23, 42, 0.14) 1px, transparent 1px);
        background-size: 100% 100%, 100% 100%, 36px 36px, 36px 36px;
      }
      .grid.dark {
        background-color: #0E1524;
        background-image:
          radial-gradient(circle at 22% 30%, rgba(14, 120, 213, 0.42) 0 140px, transparent 141px),
          radial-gradient(circle at 75% 65%, rgba(217, 119, 6, 0.34) 0 180px, transparent 181px),
          linear-gradient(to right, rgba(226, 232, 240, 0.08) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(226, 232, 240, 0.08) 1px, transparent 1px);
      }
      .neutral {
        background: linear-gradient(180deg, #F1F5F9 0%, #E2E8F0 100%);
      }
      .neutral.dark {
        background: linear-gradient(180deg, #111827 0%, #0B1120 100%);
      }
    `,
  ];

  constructor() {
    super();
    /**
     * Which background to show
     * @type {'milkyway' | 'pixel' | 'sky' | 'meadow' | 'grid' | 'neutral'}
     */
    this.scene = DEFAULT_SCENE;
    /**
     * Fills its positioned container instead of the window and leaves the page colors alone
     * @type {boolean}
     */
    this.contained = false;
    this._theme = 'light';
    this._painted = { look: '', size: '' };
  }

  connectedCallback() {
    super.connectedCallback();
    this._readTheme();
    this._themeObserver = new MutationObserver(() => this._readTheme());
    for (const el of ancestors(this)) this._themeObserver.observe(el, { attributeFilter: ['data-theme'] });
    this._sizeObserver = new ResizeObserver(() => this._onResize());
    this._sizeObserver.observe(this);
    if (this.hasUpdated) this._syncPage();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._themeObserver.disconnect();
    this._sizeObserver.disconnect();
    clearTimeout(this._resizeTimer);
    pageColor.release(this);
  }

  updated() {
    this._paint();
    this._syncPage();
  }

  render() {
    return html`<div class="scene ${this._scene} ${this._theme}" part="scene" aria-hidden="true"><canvas></canvas></div>`;
  }

  /** An unknown name falls back to the default scene. */
  get _scene() {
    return Object.hasOwn(EDGES, this.scene ?? '') ? this.scene : DEFAULT_SCENE;
  }

  _readTheme() {
    for (const el of ancestors(this)) {
      const theme = el.getAttribute('data-theme');
      if (!theme) continue;
      this._theme = theme === 'dark' ? 'dark' : 'light';
      return;
    }
    this._theme = 'light';
  }

  /** Only a visible backdrop colors the page. An update can still arrive after the element is removed. */
  _syncPage() {
    if (this.contained || !this.isConnected || !this.clientHeight) pageColor.release(this);
    else pageColor.set(this, EDGES[this._scene][this._theme]);
  }

  _onResize() {
    // Hiding the element or showing it again also changes its size.
    if (!this.clientHeight || !pageColor.owners.has(this)) this._syncPage();
    clearTimeout(this._resizeTimer);
    // While the window is being resized the last painting stays; a new one is only urgent when the
    // current scene has none yet, e.g. a thumbnail in a menu that has just opened.
    if (this._painted.look === `${this._scene} ${this._theme}`) this._resizeTimer = setTimeout(() => this._paint(), 120);
    else this._paint();
  }

  _paint() {
    const painter = PAINTERS[this._scene];
    const { clientWidth: width, clientHeight: height } = this;
    if (!painter || !width || !height) return;
    const next = { look: `${this._scene} ${this._theme}`, size: [width, height, devicePixelRatio].join() };
    if (next.look === this._painted.look && next.size === this._painted.size) return;
    const canvas = this.renderRoot?.querySelector('canvas');
    if (!canvas) return;
    painter(canvas, width, height, this._theme);
    this._painted = next;
  }
}
