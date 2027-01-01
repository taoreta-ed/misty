import { html, css, nothing } from 'lit';
import { MistyFormControl } from '../base/form-control.js';
import { submitWith } from '../base/submit.js';
import { reset, motion, focusRing } from '../styles/shared.js';

/**
 * Action button with a soft ripple. With `href` it renders a link that looks the same.
 * @element misty-button
 * @slot - label, with an optional icon
 * @csspart button - the native button or link
 * @attr {'true' | 'false' | 'mixed'} aria-pressed - whether it is on, in a button that stays pressed. Ignored with `href`.
 * @attr {'true' | 'false'} aria-expanded - whether what it opens is open
 * @attr {'true' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'} aria-haspopup - what it opens
 * @attr {'page' | 'step' | 'location' | 'date' | 'time' | 'true'} aria-current - marks it as the current one of its group
 */
export class MistyButton extends MistyFormControl {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    variant: { reflect: true },
    size: { reflect: true },
    type: { reflect: true },
    value: {},
    href: { reflect: true },
    target: { reflect: true },
    rel: { reflect: true },
    download: { reflect: true },
    // They take over the native properties, like `ariaLabel`: screen readers announce the inner element.
    ariaPressed: { attribute: 'aria-pressed', reflect: true },
    ariaExpanded: { attribute: 'aria-expanded', reflect: true },
    ariaHasPopup: { attribute: 'aria-haspopup', reflect: true },
    ariaCurrent: { attribute: 'aria-current', reflect: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    focusRing,
    css`
      :host {
        display: inline-block;
        --_h: 36px;
        --_px: var(--misty-space-4);
        --_fs: var(--misty-font-size-md);
      }

      :host([size='sm']) { --_h: 28px; --_px: var(--misty-space-3); --_fs: var(--misty-font-size-xs); }
      :host([size='lg']) { --_h: 44px; --_px: var(--misty-space-6); --_fs: var(--misty-font-size-lg); }

      /* Plain element selectors, so a subclass can still restyle the button with one. */
      :is(button, a) {
        position: relative;
        overflow: hidden;
        isolation: isolate;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--misty-space-2);
        width: 100%;
        height: var(--_h);
        padding: 0 var(--_px);
        border-radius: var(--misty-radius-lg);
        border: 1px solid var(--_bd);
        background: var(--_bg);
        color: var(--_fg);
        box-shadow: var(--_shadow, none);
        font: inherit;
        font-size: var(--_fs);
        font-weight: var(--misty-font-weight-medium);
        letter-spacing: 0.01em;
        white-space: nowrap;
        cursor: pointer;
        text-decoration: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition: var(--_transition);
      }

      /* primary (default) — solid accent, white text */
      :is(button, a) {
        --_fg: var(--misty-text-on-accent);
        --_bg: var(--misty-accent-6);
        --_bd: transparent;
        --_ripple: color-mix(in srgb, white 28%, transparent);
        --_shadow: var(--misty-elevation-1);
      }
      /* Between two steps that keep white text over 4.5:1. Hover only where there is a pointer: a tap leaves it on. */
      @media (hover: hover) {
        :host([variant='primary']) :is(button, a):hover:not(:disabled, [aria-disabled='true']) { --_bg: color-mix(in srgb, var(--misty-accent-6), var(--misty-accent-7)); }
      }
      :host([variant='primary']) :is(button, a):active:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-accent-7); --_shadow: none; }

      /* tinted — translucent accent glass */
      :host([variant='tinted']) :is(button, a) {
        --_fg: var(--misty-accent-text);
        --_bg: var(--misty-accent-light-2);
        --_bd: var(--misty-accent-light-3);
        --_ripple: var(--misty-accent-light-3);
        --_shadow: none;
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
      }
      @media (hover: hover) {
        :host([variant='tinted']) :is(button, a):hover:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-accent-light-3); --_bd: var(--misty-accent-light-4); }
      }
      :host([variant='tinted']) :is(button, a):active:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-accent-light-4); }

      /* glass — neutral frosted */
      :host([variant='glass']) :is(button, a) {
        --_fg: var(--misty-text-1);
        --_bg: var(--misty-surface-1);
        --_bd: var(--misty-glass-effect-edge);
        --_ripple: var(--misty-fill-3);
        --_shadow: 0 0 0 1px var(--misty-border-2);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
      }
      @media (hover: hover) {
        :host([variant='glass']) :is(button, a):hover:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-surface-3); --_shadow: 0 0 0 1px var(--misty-border-3); }
      }
      :host([variant='glass']) :is(button, a):active:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-surface-2); }

      /* ghost — invisible until hovered */
      :host([variant='ghost']) :is(button, a) {
        --_fg: var(--misty-text-2);
        --_bg: transparent;
        --_bd: transparent;
        --_ripple: var(--misty-fill-3);
        --_shadow: none;
      }
      @media (hover: hover) {
        :host([variant='ghost']) :is(button, a):hover:not(:disabled, [aria-disabled='true']) { --_fg: var(--misty-text-1); --_bg: var(--misty-fill-2); }
      }
      :host([variant='ghost']) :is(button, a):active:not(:disabled, [aria-disabled='true']) { --_bg: var(--misty-fill-3); }

      :is(button, a):focus-visible {
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      :is(button, a):is(:disabled, [aria-disabled='true']) {
        opacity: 0.45;
        cursor: not-allowed;
        box-shadow: none;
      }

      .ripple {
        position: absolute;
        z-index: -1;
        border-radius: 50%;
        transform: scale(0);
        pointer-events: none;
        background: var(--_ripple);
        animation: ripple 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      @keyframes ripple {
        to {
          transform: scale(2.2);
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .ripple { display: none; }
      }

      @media (forced-colors: active) {
        :is(button, a) { background: ButtonFace; border-color: ButtonText; color: ButtonText; }
        a { border-color: LinkText; color: LinkText; }
        :is(button, a):is(:disabled, [aria-disabled='true']) { border-color: GrayText; color: GrayText; opacity: 1; }
        .ripple { display: none; }
      }
    `,
  ];

  constructor() {
    super();
    /**
     * Visual weight
     * @type {'primary' | 'tinted' | 'glass' | 'ghost'}
     */
    this.variant = 'primary';
    /**
     * 28, 36 or 44 px tall
     * @type {'sm' | 'md' | 'lg'}
     */
    this.size = 'md';
    /**
     * `submit` and `reset` act on the parent form. Ignored with `href`.
     * @type {'button' | 'submit' | 'reset'}
     */
    this.type = 'button';
    /**
     * Sent with `name` when a submit button is pressed
     * @type {string}
     */
    this.value = '';
    /**
     * Renders an `<a>` instead of a `<button>`
     * @type {string | null | undefined}
     */
    this.href = undefined;
    /**
     * Link target, e.g. `_blank`
     * @type {string | null | undefined}
     */
    this.target = undefined;
    /**
     * Link relationship
     * @type {string | null | undefined}
     */
    this.rel = undefined;
    /**
     * Downloads the link, optionally with this file name
     * @type {string | null | undefined}
     */
    this.download = undefined;
  }

  /**
   * Its content names it. Looking for external labels makes the browser go through the whole page.
   * @protected
   */
  get namesItself() {
    return true;
  }

  /** @param {FocusOptions} [options] */
  focus(options) {
    this.renderRoot.querySelector('button, a')?.focus(options);
  }

  /** Presses the button, or follows the link. */
  click() {
    const button = /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('button, a'));
    if (button) button.click();
    else super.click();
  }

  render() {
    return this.href == null ? this._renderButton() : this._renderLink();
  }

  _renderButton() {
    return html`
      <button
        part="button"
        type="button"
        aria-label=${this.ariaLabel ?? nothing}
        aria-pressed=${this.ariaPressed ?? nothing}
        aria-expanded=${this.ariaExpanded ?? nothing}
        aria-haspopup=${this.ariaHasPopup ?? nothing}
        aria-current=${this.ariaCurrent ?? nothing}
        ?disabled=${this.isDisabled}
        @pointerdown=${this._ripple}
        @click=${this._onClick}
      >
        <slot></slot>
      </button>
    `;
  }

  /** Links have no `disabled`: without `href` they stop working, and the role keeps them announced as links. */
  _renderLink() {
    const off = this.isDisabled;
    return html`
      <a
        part="button"
        href=${off ? nothing : this.href}
        target=${this.target ?? nothing}
        rel=${this.rel ?? nothing}
        download=${this.download ?? nothing}
        role=${off ? 'link' : nothing}
        aria-label=${this.ariaLabel ?? nothing}
        aria-expanded=${this.ariaExpanded ?? nothing}
        aria-haspopup=${this.ariaHasPopup ?? nothing}
        aria-current=${this.ariaCurrent ?? nothing}
        aria-disabled=${off ? 'true' : nothing}
        @pointerdown=${this._ripple}
        @click=${this._onLinkClick}
      >
        <slot></slot>
      </a>
    `;
  }

  /** A disabled native button fires no clicks; neither does a disabled link. */
  _onLinkClick(e) {
    if (this.isDisabled) e.stopImmediatePropagation();
  }

  _onClick() {
    const form = this.form;
    if (!form || this.isDisabled) return;
    if (this.type === 'submit') {
      submitWith(form, { name: this.name, value: this.value });
    } else if (this.type === 'reset') {
      form.reset();
    }
  }

  _ripple(e) {
    if (this.isDisabled) return;
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    Object.assign(ripple.style, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${e.clientX - rect.left - size / 2}px`,
      top: `${e.clientY - rect.top - size / 2}px`,
    });
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  }
}
