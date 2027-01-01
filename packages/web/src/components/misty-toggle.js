import { html, css, nothing } from 'lit';
import { MistyCheckable } from '../base/checkable.js';
import { reset, motion, focusRing } from '../styles/shared.js';

/**
 * Binary switch (`role="switch"`) with a glass track and a flat knob.
 * @element misty-toggle
 * @slot - label, instead of the `label` attribute
 * @fires {Event} input - when the user flips it
 * @fires {Event} change - when the user flips it
 */
export class MistyToggle extends MistyCheckable {
  /** @protected */
  static toggleKeys = [' ', 'Enter'];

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
        gap: var(--misty-space-3);
        cursor: pointer;
        outline: none;
      }

      :host([disabled]) .control,
      .control[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .track {
        position: relative;
        flex: none;
        width: 40px;
        height: 22px;
        border-radius: var(--misty-radius-pill);
        background: var(--misty-fill-3);
        border: 1px solid var(--misty-border-3);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
        transition: var(--_transition);
      }

      @media (prefers-contrast: more) {
        .track { border-color: var(--misty-border-control); }
      }

      @media (hover: hover) {
        .control:hover:not([aria-disabled='true']) .track { background: var(--misty-fill-4); }
      }

      .thumb {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: var(--misty-color-white);
        box-shadow: var(--misty-elevation-1), 0 0 0 1px var(--misty-border-2);
        transition: transform var(--_normal) var(--_ease);
      }

      :host([checked]) .track {
        background: var(--misty-accent-6);
        border-color: transparent;
      }

      @media (hover: hover) and (forced-colors: none) {
        :host([checked]) .control:hover:not([aria-disabled='true']) .track {
          background: color-mix(in srgb, var(--misty-accent-6), var(--misty-accent-7));
        }
      }

      :host([checked]) .thumb {
        transform: translateX(18px);
        box-shadow: var(--misty-elevation-1);
      }

      .control:focus-visible .track {
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      .label {
        font-size: var(--misty-font-size-md);
        color: var(--misty-text-1);
      }

      @media (forced-colors: active) {
        .thumb { background: ButtonText; }
        :host([checked]) .control .track { background: Highlight; border-color: Highlight; }
        :host([checked]) .thumb { background: HighlightText; }
        :host([disabled]) .control,
        .control[aria-disabled='true'] { opacity: 1; }
        .control[aria-disabled='true'] .label { color: GrayText; }
        .control[aria-disabled='true'] .track { border-color: GrayText; }
        .control[aria-disabled='true'] .thumb { background: GrayText; }
        :host([checked]) .control[aria-disabled='true'] .track { background: GrayText; border-color: GrayText; }
        :host([checked]) .control[aria-disabled='true'] .thumb { background: Canvas; }
      }
    `,
  ];

  render() {
    return html`
      <div
        class="control"
        role="switch"
        tabindex=${this.isDisabled ? -1 : 0}
        aria-label=${this.accessibleName ?? nothing}
        aria-checked=${String(this.checked)}
        aria-disabled=${String(this.isDisabled)}
        aria-required=${String(this.required)}
        @keydown=${this.handleKeyDown}
      >
        <span class="track"><span class="thumb"></span></span>
        <span class="label" id="label" ?hidden=${!this.label}>${this.label}</span>
        <slot></slot>
      </div>
    `;
  }
}
