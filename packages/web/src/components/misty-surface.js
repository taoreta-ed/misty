import { LitElement, html, css } from 'lit';
import { reset, motion, glass } from '../styles/shared.js';

/**
 * Frosted glass container.
 * @attr {'1'|'2'|'3'} elevation - 1 grouping anchor, 2 card (default), 3 floating panel
 * @attr {'none'|'sm'|'md'|'lg'} padding - inner spacing (default md)
 * @attr {boolean} interactive - hover/press feedback for clickable cards
 * @csspart surface - the glass layer
 */
export class MistySurface extends LitElement {
  static properties = {
    elevation: { reflect: true },
    padding: { reflect: true },
    interactive: { type: Boolean, reflect: true },
  };

  static styles = [
    reset,
    motion,
    glass,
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
      :host([interactive]:hover) {
        --_surface: var(--misty-surface-3);
        --_shadow: var(--misty-elevation-3);
      }

      :host([interactive]) {
        outline: none;
      }

      :host([interactive]:focus-visible) .glass {
        box-shadow: var(--_shadow), 0 0 0 3px var(--misty-focus-ring);
      }

      :host([interactive]:active) {
        --_surface: var(--misty-surface-2);
        --_shadow: var(--misty-elevation-1);
      }
    `,
  ];

  constructor() {
    super();
    this.elevation = '2';
    this.padding = 'md';
    this.interactive = false;
  }

  render() {
    return html`<div class="glass" part="surface"><slot></slot></div>`;
  }
}
