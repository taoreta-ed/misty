import { LitElement, html, css } from 'lit';
import { reset } from '../styles/shared.js';

/**
 * Compact status label.
 * @attr {'neutral'|'accent'|'success'|'warning'|'danger'|'info'} variant
 * @attr {'tinted'|'plain'} appearance - tinted pill (default) or plain colored text, no fill or border
 * @attr {boolean} dot - show a leading status dot
 */
export class MistyBadge extends LitElement {
  static properties = {
    variant: { reflect: true },
    appearance: { reflect: true },
    dot: { type: Boolean, reflect: true },
  };

  static styles = [
    reset,
    css`
      :host {
        --_fg: var(--misty-text-2);
        --_bg: var(--misty-fill-2);
        --_bd: var(--misty-border-3);
        --_dot: var(--misty-text-3);

        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 20px;
        padding: 0 8px;
        border-radius: var(--misty-radius-pill);
        /* Compact uppercase label: reads as metadata, never as a clickable action. */
        font-size: var(--misty-font-size-2xs);
        font-weight: var(--misty-font-weight-bold);
        text-transform: uppercase;
        letter-spacing: 0.06em;
        line-height: 1;
        white-space: nowrap;
        color: var(--_fg);
        background: var(--_bg);
        border: var(--misty-badge-border-width, 2px) solid
          color-mix(in srgb, var(--_bd) calc(var(--misty-badge-outline, 1) * 100%), transparent);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
      }

      :host([variant='accent']) { --_fg: var(--misty-accent-text); --_bg: var(--misty-accent-light-2); --_bd: var(--misty-accent-light-4); --_dot: var(--misty-accent-icon); }
      :host([variant='success']) { --_fg: var(--misty-success-text); --_bg: var(--misty-success-light-2); --_bd: var(--misty-success-light-4); --_dot: var(--misty-success-icon); }
      :host([variant='warning']) { --_fg: var(--misty-warning-text); --_bg: var(--misty-warning-light-2); --_bd: var(--misty-warning-light-4); --_dot: var(--misty-warning-icon); }
      :host([variant='danger']) { --_fg: var(--misty-danger-text); --_bg: var(--misty-danger-light-2); --_bd: var(--misty-danger-light-4); --_dot: var(--misty-danger-icon); }
      :host([variant='info']) { --_fg: var(--misty-info-text); --_bg: var(--misty-info-light-2); --_bd: var(--misty-info-light-4); --_dot: var(--misty-info-icon); }

      .dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--_dot);
      }

      /* plain: just colored text (+ optional dot). No fill, border or blur, no side padding
         so it aligns with surrounding text. The neutral variant keeps text-2. */
      :host([appearance='plain']) {
        padding: 0;
        border: 0;
        background: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        gap: 6px;
      }

      :host([appearance='plain']) .dot {
        width: 6px;
        height: 6px;
      }
    `,
  ];

  constructor() {
    super();
    this.variant = 'neutral';
    this.appearance = 'tinted';
    this.dot = false;
  }

  render() {
    return html`${this.dot ? html`<span class="dot" aria-hidden="true"></span>` : null}<slot></slot>`;
  }
}
