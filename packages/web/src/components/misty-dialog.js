import { LitElement, html, css, isServer, nothing } from 'lit';
import { visibleArea } from '../base/viewport.js';
import { reset, motion, glass, focusRing } from '../styles/shared.js';

/** Element with the focus, also inside the Shadow DOM of a component. */
function focused() {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/** Whoever is opening the dialog. Safari does not focus a button when it is clicked: the click tells which one it is. */
function currentOpener() {
  const el = focused();
  if (el && el !== document.body) return el;
  return window.event?.composedPath().find((target) => /** @type {HTMLElement} */ (target).tabIndex >= 0);
}

/** Open dialogs. While there is any, the page behind does not scroll. */
const openDialogs = new Set();
const LOCK = ['overflow', 'scrollbarGutter', 'paddingRight'];
let pageStyle;

function lockPage(dialog) {
  if (!openDialogs.size) {
    const root = document.documentElement;
    const { clientWidth } = root;
    pageStyle = LOCK.map((name) => root.style[name]);
    // The scroll bar leaves its space, so the page does not move sideways. The gutter ignores custom scroll bars.
    if (window.innerWidth > clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    if (root.clientWidth > clientWidth) root.style.paddingRight = `${root.clientWidth - clientWidth}px`;
  }
  openDialogs.add(dialog);
}

function unlockPage(dialog) {
  if (!openDialogs.delete(dialog) || openDialogs.size) return;
  LOCK.forEach((name, i) => (document.documentElement.style[name] = pageStyle[i]));
}

/**
 * Modal dialog on a floating glass layer, with a title, a close button, a body that scrolls and a row of actions.
 * It is a native `<dialog>` inside, so the browser keeps the focus in and the page behind inert.
 * @element misty-dialog
 * @attr {string} aria-label - accessible name, instead of the title
 * @slot - body
 * @slot footer - actions, at the end. They stay in view when the body scrolls.
 * @fires {Event} cancel - when the user dismisses it (Escape, the close button or the back gesture). Cancelable: `preventDefault()` keeps it open
 * @fires {Event} close - after it closes
 * @csspart dialog - the glass layer
 * @csspart heading - the title
 * @csspart close - the close button
 * @csspart body - the area that scrolls
 * @csspart footer - the row of actions
 */
export class MistyDialog extends LitElement {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    open: { type: Boolean, reflect: true },
    heading: {},
    size: { reflect: true },
    closeLabel: { attribute: 'close-label' },
    // Takes over the native property: the inner <dialog> needs the name, not the host.
    ariaLabel: { attribute: 'aria-label', reflect: true },
    _scrolls: { state: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    glass,
    focusRing,
    css`
      :host {
        display: contents;
        --_width: 560px;
        --_pad: var(--misty-space-6);
        --_edge: var(--misty-space-4);
      }

      :host([size='sm']) { --_width: 400px; }
      :host([size='lg']) { --_width: 760px; }

      dialog {
        /* It floats over the page, also when it is written inside another glass layer. */
        --_misty-nested-alpha: initial;
        --_misty-nested-filter: initial;
        --_surface: var(--misty-surface-popup);
        --_shadow: 0 0 0 1px var(--misty-border-3), var(--misty-elevation-3);
        /* The part of the window that the keyboard of a phone leaves free. See _fit(). */
        inset: var(--_top, 0px) 0 calc(100% - var(--_top, 0px) - var(--_height, 100%));
        width: min(var(--_width), 100% - 2 * var(--_edge));
        max-width: none;
        max-height: calc(var(--_height, 100%) - 2 * var(--_edge) - env(safe-area-inset-top) - env(safe-area-inset-bottom));
        padding: 0;
        overflow: hidden;
        border-radius: var(--misty-radius-md);
        color: var(--misty-text-1);
        font-size: var(--misty-font-size-md);
        line-height: normal;
        text-align: start;
        white-space: normal;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
        animation: appear var(--_normal) var(--_ease);
      }

      dialog::backdrop {
        /* Longer than the window: when Safari on iOS moves the view up for the keyboard, it shows what is below. */
        inset: 0 0 -50vh;
        background: var(--misty-surface-1);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
        animation: appear var(--_normal) var(--_ease);
      }

      @keyframes appear {
        from {
          opacity: 0;
        }
      }

      .head {
        display: flex;
        align-items: flex-start;
        gap: var(--misty-space-3);
        /* The close button lines up with the body by its icon, not by its edge. */
        padding: var(--misty-space-4) var(--misty-space-4) var(--misty-space-2) var(--_pad);
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        padding: 4px 0;
        font-size: var(--misty-font-size-xl);
        font-weight: var(--misty-font-weight-semibold);
        line-height: 28px;
        letter-spacing: -0.015em;
        overflow-wrap: anywhere;
      }

      .close {
        flex: none;
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        margin-left: auto;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--misty-text-2);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: var(--_transition);
      }

      @media (hover: hover) {
        .close:hover {
          background: var(--misty-fill-2);
          color: var(--misty-text-1);
        }
      }

      .close:active {
        background: var(--misty-fill-3);
      }

      .close svg {
        width: 16px;
        height: 16px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
      }

      :is(.close, .body):focus-visible {
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      .body {
        flex: 0 1 auto;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: var(--misty-space-2) var(--_pad) var(--_pad);
        border-radius: var(--misty-radius-sm); /* for its focus ring */
      }

      /* It gets the focus when the dialog opens, but there is nothing to do with the keyboard in it. */
      .body[tabindex='-1'] {
        outline: none;
      }

      .body[tabindex='0'] {
        --_focus-gap: -5px;
      }

      .foot {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: var(--misty-space-2);
        padding: 0 var(--_pad) var(--_pad);
      }

      /* A form with the actions: its buttons take part in the row. */
      .foot ::slotted(form) {
        display: contents;
      }

      /* The body continues under the edges. */
      .scrolls .head {
        border-bottom: 1px solid var(--misty-border-2);
      }

      .scrolls .foot {
        padding-top: var(--misty-space-4);
        border-top: 1px solid var(--misty-border-2);
      }

      ::slotted(:first-child) { margin-top: 0; }
      ::slotted(:last-child) { margin-bottom: 0; }
      ::slotted(p) { line-height: 1.5; }

      /* On a phone it sits next to the thumb, and the actions share the width. */
      @media (max-width: 480px) {
        :host {
          --_pad: var(--misty-space-5);
          --_edge: var(--misty-space-2);
        }

        dialog {
          margin-bottom: calc(var(--_edge) + env(safe-area-inset-bottom));
        }

        .foot ::slotted(*) {
          flex: 1 1 120px;
        }

        /* From here its buttons cannot be reached one by one. */
        .foot ::slotted(form) {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr));
          gap: var(--misty-space-2);
          flex-basis: 100%;
        }
      }

      @media (forced-colors: active) {
        dialog { background: Canvas; border-color: CanvasText; }
        .close { color: ButtonText; }
      }
    `,
  ];

  constructor() {
    super();
    /**
     * Whether it is open. Setting it opens or closes the dialog.
     * @type {boolean}
     */
    this.open = false;
    /**
     * Visible title. It also names the dialog, unless there is an `aria-label`.
     * @type {string}
     */
    this.heading = '';
    /**
     * Width: 400, 560 or 760 px, or less if the window is narrower
     * @type {'sm' | 'md' | 'lg'}
     */
    this.size = 'md';
    /**
     * Accessible name of the close button, in the language of the page
     * @type {string}
     */
    this.closeLabel = 'Close';
    /**
     * What `close()` or the pressed button said. Empty again each time it opens.
     * @type {string}
     */
    this.returnValue = '';
    this._scrolls = false;
    /**
     * @type {Element | undefined}
     */
    this._opener = undefined;
    // Capture, so that it also works if the page stops the event.
    this.addEventListener('submit', (e) => this._onSubmit(/** @type {SubmitEvent} */ (e)), true);
  }

  get open() {
    return this._isOpen;
  }

  set open(open) {
    // Asked now: when it opens, after rendering, the click is over.
    if (open && !this._isOpen && !isServer) this._opener = currentOpener();
    this._isOpen = Boolean(open);
  }

  get _dialog() {
    return /** @type {HTMLDialogElement | null} */ (this.renderRoot?.querySelector('dialog'));
  }

  /** Opens it. The same as setting `open`, but without waiting for the next update. */
  showModal() {
    this.open = true;
    this._apply();
  }

  /**
   * Closes it, without a `cancel` event.
   * @param {string} [returnValue] - kept in `returnValue`
   */
  close(returnValue) {
    if (!this.open) return;
    if (returnValue !== undefined) this.returnValue = String(returnValue);
    this.open = false;
    this._apply();
  }

  connectedCallback() {
    super.connectedCallback();
    this._apply(); // it was moved while open
  }

  /** The browser already took it out of the top layer. `open` stays, as in a native dialog. */
  disconnectedCallback() {
    super.disconnectedCallback();
    this._sizes?.disconnect();
    if (!this._dialog?.open) return;
    this._dialog.removeAttribute('open');
    this._release();
  }

  updated(changed) {
    super.updated(changed);
    if (changed.has('open')) this._apply();
  }

  /** Brings the native dialog to the state in `open`. */
  _apply() {
    const dialog = this._dialog;
    if (!dialog || !this.isConnected || dialog.open === this.open) return;
    if (!this.open) {
      dialog.close();
      this._release();
      return;
    }
    // Otherwise, dismissing it would repeat the last answer.
    this.returnValue = '';
    dialog.showModal();
    lockPage(this);
    this._fit();
    for (const type of ['resize', 'scroll']) window.visualViewport?.addEventListener(type, this._fit);
    this._focusFirst();
    const body = this.renderRoot.querySelector('.body');
    this._sizes = new ResizeObserver((entries) => {
      this._scrolls = body.scrollHeight > body.clientHeight;
      if (entries.some(({ target }) => target === body)) this._revealField();
    });
    for (const el of [body, body.firstElementChild]) this._sizes.observe(el);
  }

  /** Keeps the dialog in the part of the window that can be seen, above the keyboard. */
  _fit = () => {
    const area = visibleArea();
    const { style } = this._dialog;
    style.setProperty('--_top', area && `${area.top}px`);
    style.setProperty('--_height', area && `${area.height}px`);
  };

  /** With less room, the field in use may be out of view in the body. Only the body scrolls, not the page. */
  _revealField() {
    const active = /** @type {Document | ShadowRoot} */ (this.getRootNode()).activeElement;
    const child = [...this.children].find((el) => el.contains(active));
    if (!child || child.slot) return;
    const body = this.renderRoot.querySelector('.body');
    const [field, view] = [active, body].map((el) => el.getBoundingClientRect());
    const margin = 8; // for the focus ring
    const [above, below] = [field.top - margin - view.top, field.bottom + margin - view.bottom];
    if (above < 0) body.scrollTop += above;
    else if (below > 0) body.scrollTop += Math.min(above, below);
  }

  /** Leaves the page as it was. */
  _release() {
    this._sizes?.disconnect();
    for (const type of ['resize', 'scroll']) window.visualViewport?.removeEventListener(type, this._fit);
    unlockPage(this);
    const opener = /** @type {HTMLElement | undefined} */ (this._opener);
    this._opener = undefined;
    // The browser gives the focus back only to an element that had it. Otherwise, Safari leaves it in here.
    const el = document.activeElement;
    if (!el || el === document.body || this.matches(':focus-within')) opener?.focus({ preventScroll: true });
  }

  /**
   * The browser does not look for `autofocus` in slotted content. Without one, the focus goes to the body: a
   * screen reader starts there, the arrows scroll it, and a repeated Enter presses nothing.
   */
  async _focusFirst() {
    const mine = (el) => el.closest(this.localName) === this;
    const target = /** @type {any} */ ([...this.querySelectorAll('[autofocus]')].find(mine) ?? this.renderRoot.querySelector('.body'));
    target.focus();
    if (target.matches(':focus-within')) return;
    await target.updateComplete; // a component that had not rendered yet
    if (this._dialog.open) target.focus();
  }

  render() {
    const hasActions = !isServer && [...this.children].some((el) => el.slot === 'footer');
    const titled = this.heading && !this.ariaLabel;
    return html`
      <dialog
        class="glass ${this._scrolls ? 'scrolls' : ''}"
        part="dialog"
        aria-labelledby=${titled ? 'heading' : nothing}
        aria-label=${this.ariaLabel || nothing}
        @cancel=${this._onCancel}
        @close=${this._onClose}
      >
        <div class="head">
          <h2 id="heading" part="heading" ?hidden=${!this.heading}>${this.heading}</h2>
          <button class="close" part="close" type="button" aria-label=${this.closeLabel} @click=${() => this._dismiss()}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>
          </button>
        </div>
        <div class="body" part="body" tabindex=${this._scrolls ? 0 : -1}>
          <div><slot></slot></div>
        </div>
        <div class="foot" part="footer" ?hidden=${!hasActions}>
          <slot name="footer" @slotchange=${() => this.requestUpdate()}></slot>
        </div>
      </dialog>
    `;
  }

  /** The user leaves without answering. */
  _dismiss(cancelable = true) {
    if (this.dispatchEvent(new Event('cancel', { cancelable }))) this.close();
  }

  /**
   * Escape or the back gesture. The second time in a row, without using the page in between, browsers close the
   * dialog no matter what: that event is not cancelable. A file field inside also has a `cancel`, and it bubbles.
   */
  _onCancel(e) {
    if (e.target !== e.currentTarget) return;
    e.preventDefault(); // closed here, `open` changes at once
    this._dismiss(e.cancelable);
  }

  async _onClose(e) {
    if (e.target !== e.currentTarget) return;
    if (this.open && !this._dialog.open) {
      this.open = false; // the browser closed it by itself
      this._release();
    }
    await this.updateComplete; // the attribute is up to date in the event
    this.dispatchEvent(new Event('close'));
  }

  /**
   * `<form method="dialog">` looks for a <dialog> among its ancestors, and this one is in the Shadow DOM. It
   * closes when the event ends, so any listener in the page can still cancel it.
   * @param {SubmitEvent} event
   */
  _onSubmit(event) {
    const form = /** @type {HTMLFormElement} */ (event.target);
    const { submitter } = event;
    const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method');
    if (method?.toLowerCase() !== 'dialog' || form.closest(this.localName) !== this) return;
    const finish = (e) => {
      if (e && e !== event) return;
      window.removeEventListener('submit', finish);
      clearTimeout(timer);
      if (event.defaultPrevented) return;
      event.preventDefault(); // or it would also close a native <dialog> around this one
      this.close(submitter?.getAttribute('value') ?? undefined);
    };
    window.addEventListener('submit', finish);
    const timer = setTimeout(finish); // the page stopped the event on its way
  }
}
