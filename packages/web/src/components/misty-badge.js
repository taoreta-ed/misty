import { LitElement, html, css } from 'lit';
import { reset } from '../styles/shared.js';

/**
 * Pill-shaped status label in tinted glass.
 * @attr {'neutral'|'accent'|'success'|'warning'|'danger'|'info'} variant
 * @attr {boolean} dot - show a leading status dot
 */
export class MistyBadge extends LitElement {
  static properties = {
    variant: { reflect: true },
    dot: { type: Boolean, reflect: true },
  };

  static styles = [
    reset,
    css`
      :host {
        --_fg: var(--misty-text-2);
        --_bg: var(--misty-fill-2);
        --_bd: var(--misty-border-2);
        --_dot: var(--misty-text-3);

        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 22px;
        padding: 0 10px;
        border-radius: var(--misty-radius-pill);
        font-size: var(--misty-font-size-xs);
        font-weight: var(--misty-font-weight-semibold);
        letter-spacing: 0.015em;
        line-height: 1;
        white-space: nowrap;
        color: var(--_fg);
        background: var(--_bg);
        border: 1px solid color-mix(in srgb, var(--_bd) calc(var(--misty-badge-outline, 1) * 100%), transparent);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
      }

      :host([variant='accent']) { --_fg: var(--misty-accent-text); --_bg: var(--misty-accent-light-2); --_bd: var(--misty-accent-light-3); --_dot: var(--misty-accent-6); }
      :host([variant='success']) { --_fg: var(--misty-success-text); --_bg: var(--misty-success-light-2); --_bd: var(--misty-success-light-3); --_dot: var(--misty-success-6); }
      :host([variant='warning']) { --_fg: var(--misty-warning-text); --_bg: var(--misty-warning-light-2); --_bd: var(--misty-warning-light-3); --_dot: var(--misty-warning-6); }
      :host([variant='danger']) { --_fg: var(--misty-danger-text); --_bg: var(--misty-danger-light-2); --_bd: var(--misty-danger-light-3); --_dot: var(--misty-danger-6); }
      :host([variant='info']) { --_fg: var(--misty-info-text); --_bg: var(--misty-info-light-2); --_bd: var(--misty-info-light-3); --_dot: var(--misty-info-6); }

      .dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--_dot);
      }
    `,
  ];

  constructor() {
    super();
    this.variant = 'neutral';
    this.dot = false;
  }

  render() {
    return html`${this.dot ? html`<span class="dot" aria-hidden="true"></span>` : null}<slot></slot>`;
  }
}
