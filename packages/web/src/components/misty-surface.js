import { LitElement, html, css } from 'lit';
import { reset, motion, glass, focusRing } from '../styles/shared.js';

/**
 * Frosted glass container.
 * @element misty-surface
 * @slot - content
 * @csspart surface - the glass layer
 */
export class MistySurface extends LitElement {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    elevation: { reflect: true },
    padding: { reflect: true },
    interactive: { type: Boolean, reflect: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    glass,
    focusRing,
    css`
      :host {
        display: block;
        --_surface: var(--misty-surface-2);
        --_shadow: var(--misty-elevation-2);
        --_pad: var(--misty-space-5);
      }

      :host([elevation='1']) {
        --_surface: var(--misty-surface-1);
        --_shadow: var(--misty-elevation-1);
      }

      :host([elevation='3']) {
        --_surface: var(--misty-surface-3);
        --_shadow: var(--misty-elevation-3);
      }

      :host([padding='none']) { --_pad: 0; }
      :host([padding='sm']) { --_pad: var(--misty-space-3); }
      :host([padding='lg']) { --_pad: var(--misty-space-6); }

      .glass {
        height: 100%;
        padding: var(--_pad);
        border-radius: var(--misty-radius-md);
        transition: var(--_transition);
      }

      :host([interactive]) .glass {
        cursor: pointer;
      }

      /* No vertical jump: the layer just becomes denser and casts a deeper shadow. */
      @media (hover: hover) {
        :host([interactive]:hover) {
          --_surface: var(--misty-surface-3);
          --_shadow: var(--misty-elevation-3);
        }
      }

      :host([interactive]) {
        outline: none;
      }

      :host([interactive]:focus-visible) .glass {
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      :host([interactive]:active) {
        --_surface: var(--misty-surface-2);
        --_shadow: var(--misty-elevation-1);
      }
    `,
  ];

  constructor() {
    super();
    /**
     * 1 grouping anchor, 2 card, 3 floating panel
     * @type {'1' | '2' | '3'}
     */
    this.elevation = '2';
    /**
     * Inner spacing
     * @type {'none' | 'sm' | 'md' | 'lg'}
     */
    this.padding = 'md';
    /**
     * Hover and press feedback for clickable cards
     * @type {boolean}
     */
    this.interactive = false;
  }

  render() {
    return html`<div class="glass" part="surface"><slot></slot></div>`;
  }
}
