import { html, css, nothing } from 'lit';
import { MistyCheckable } from '../base/checkable.js';
import { reset, motion, focusRing } from '../styles/shared.js';

/**
 * Checkbox (`role="checkbox"`) with a tinted fill when checked.
 * @element misty-checkbox
 * @slot - label, instead of the `label` attribute
 * @fires {Event} input - when the user flips it
 * @fires {Event} change - when the user flips it
 */
export class MistyCheckbox extends MistyCheckable {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    indeterminate: { type: Boolean, reflect: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    focusRing,
    css`
      :host {
        display: inline-flex;
        user-select: none;
      }

      .control {
        display: inline-flex;
        align-items: center;
        gap: var(--misty-space-2);
        cursor: pointer;
        outline: none;
      }

      .control[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .box {
        flex: none;
        width: 18px;
        height: 18px;
        /* 5px by default. In a box this small, radius-sm makes a circle, which reads as a radio button. */
        border-radius: calc(var(--misty-radius-md) / 3);
        display: inline-grid;
        place-items: center;
        background: var(--misty-surface-field);
        border: 1px solid var(--misty-border-3);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
        transition: var(--_transition);
      }

      @media (prefers-contrast: more) {
        .box { border-color: var(--misty-border-control); }
      }

      @media (hover: hover) {
        .control:hover:not([aria-disabled='true']) .box { border-color: var(--misty-accent-6); }
      }

      svg {
        width: 12px;
        height: 12px;
        fill: none;
        stroke: var(--misty-text-on-accent);
        stroke-width: 2.5;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .check {
        stroke-dasharray: 20;
        stroke-dashoffset: 20;
        transition: stroke-dashoffset var(--_fast) var(--_ease);
      }

      :host([checked]) .box,
      :host([indeterminate]) .box {
        background: var(--misty-accent-6);
        border-color: var(--misty-accent-6);
      }

      @media (hover: hover) and (forced-colors: none) {
        :host(:is([checked], [indeterminate])) .control:hover:not([aria-disabled='true']) .box {
          background: color-mix(in srgb, var(--misty-accent-6), var(--misty-accent-7));
          border-color: transparent;
        }
      }

      :host([checked]:not([indeterminate])) .check {
        stroke-dashoffset: 0;
      }

      .dash {
        display: none;
      }

      :host([indeterminate]) .dash {
        display: inline;
      }

      .control:focus-visible .box {
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      .label {
        font-size: var(--misty-font-size-md);
        color: var(--misty-text-1);
      }

      @media (forced-colors: active) {
        svg { stroke: HighlightText; }
        :host(:is([checked], [indeterminate])) .control .box { background: Highlight; border-color: Highlight; }
        .control[aria-disabled='true'] { opacity: 1; }
        .control[aria-disabled='true'] .label { color: GrayText; }
        .control[aria-disabled='true'] .box { border-color: GrayText; }
        :host(:is([checked], [indeterminate])) .control[aria-disabled='true'] .box { background: GrayText; border-color: GrayText; }
      }
    `,
  ];

  constructor() {
    super();
    /**
     * Neither on nor off, e.g. a partly selected group
     * @type {boolean}
     */
    this.indeterminate = false;
  }

  /**
   * Clicking an indeterminate checkbox resolves it, like the native element.
   * @protected
   */
  onUserToggle() {
    this.indeterminate = false;
  }

  render() {
    return html`
      <div
        class="control"
        role="checkbox"
        tabindex=${this.isDisabled ? -1 : 0}
        aria-label=${this.accessibleName ?? nothing}
        aria-checked=${this.indeterminate ? 'mixed' : String(this.checked)}
        aria-disabled=${String(this.isDisabled)}
        aria-required=${String(this.required)}
        @keydown=${this.handleKeyDown}
      >
        <span class="box">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <polyline class="check" points="3.2 8.5 6.6 11.8 12.8 4.4"></polyline>
            <line class="dash" x1="4" y1="8" x2="12" y2="8"></line>
          </svg>
        </span>
        <span class="label" id="label" ?hidden=${!this.label}>${this.label}</span>
        <slot></slot>
      </div>
    `;
  }
}
