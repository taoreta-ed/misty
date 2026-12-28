import { LitElement, html, css } from 'lit';
import { reset } from '../styles/shared.js';

/**
 * Compact status label. Always uppercase, by design: it reads as metadata and never as an action. For names
 * whose spelling matters ("Node.js"), use plain text instead.
 * @element misty-badge
 * @slot - label text
 */
export class MistyBadge extends LitElement {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    variant: { reflect: true },
    appearance: { reflect: true },
    dot: { type: Boolean, reflect: true },
  };

  /** @type {import('lit').CSSResultGroup} */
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

      :host([variant='accent']) { --_fg: var(--misty-accent-text); --_bg: var(--misty-accent-light-2); --_bd: var(--misty-accent-light-4); --_dot: var(--misty-accent-icon, var(--misty-accent-6)); }
      :host([variant='success']) { --_fg: var(--misty-success-text); --_bg: var(--misty-success-light-2); --_bd: var(--misty-success-light-4); --_dot: var(--misty-success-icon, var(--misty-success-6)); }
      :host([variant='warning']) { --_fg: var(--misty-warning-text); --_bg: var(--misty-warning-light-2); --_bd: var(--misty-warning-light-4); --_dot: var(--misty-warning-icon, var(--misty-warning-6)); }
      :host([variant='danger']) { --_fg: var(--misty-danger-text); --_bg: var(--misty-danger-light-2); --_bd: var(--misty-danger-light-4); --_dot: var(--misty-danger-icon, var(--misty-danger-6)); }
      :host([variant='info']) { --_fg: var(--misty-info-text); --_bg: var(--misty-info-light-2); --_bd: var(--misty-info-light-4); --_dot: var(--misty-info-icon, var(--misty-info-6)); }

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

      @media (forced-colors: active) {
        .dot { background: CanvasText; }
      }
    `,
  ];

  constructor() {
    super();
    /**
     * Status color
     * @type {'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'}
     */
    this.variant = 'neutral';
    /**
     * Tinted pill, or plain colored text without fill or border
     * @type {'tinted' | 'plain'}
     */
    this.appearance = 'tinted';
    /**
     * Shows a leading status dot
     * @type {boolean}
     */
    this.dot = false;
  }

  render() {
    return html`${this.dot ? html`<span class="dot" aria-hidden="true"></span>` : null}<slot></slot>`;
  }
}
