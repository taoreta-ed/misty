import { html, css, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { MistyFormControl } from '../base/form-control.js';
import { submitImplicitly } from '../base/submit.js';
import { reset, motion, focusRing } from '../styles/shared.js';

/**
 * Text field told apart from the panel by its fill, which gets denser on focus for legibility.
 * @element misty-input
 * @fires {Event} input - on every keystroke
 * @fires {Event} change - when the value is committed
 * @csspart field - the glass wrapper
 * @csspart input - the native input
 */
export class MistyInput extends MistyFormControl {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    label: {},
    placeholder: {},
    value: {},
    helper: {},
    error: { reflect: true },
    type: {},
    required: { type: Boolean, reflect: true },
    autocomplete: {},
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
    minLength: { type: Number, attribute: 'minlength' },
    maxLength: { type: Number, attribute: 'maxlength' },
    pattern: {},
    min: {},
    max: {},
    step: {},
    // Takes over the native property, like `ariaLabel`: the keyboard depends on the element that gets the focus.
    inputMode: { attribute: 'inputmode', reflect: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    focusRing,
    css`
      :host {
        display: block;
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      label {
        font-size: var(--misty-font-size-sm);
        font-weight: var(--misty-font-weight-medium);
        color: var(--misty-text-2);
        padding-left: 2px;
      }

      .required {
        color: var(--misty-danger-text);
        margin-left: 2px;
      }

      .wrap {
        border-radius: var(--misty-radius-sm);
        background: var(--misty-surface-field);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
        /* Barely visible by day and absent by night: the fill tells the field apart. Focus, errors and high contrast mark it. */
        --_line: var(--misty-border-field);
        border: 1px solid var(--_line);
        transition: var(--_transition);
      }

      @media (prefers-contrast: more) {
        .wrap { border-color: var(--misty-border-control); }
      }

      @media (hover: hover) {
        .wrap:hover { background: var(--misty-surface-field-focus); }
      }

      .wrap:focus-within {
        background: var(--misty-surface-field-focus);
        border-color: var(--misty-accent-6);
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      :host([error]) .wrap {
        border-color: var(--misty-danger-6);
      }

      :host([error]) .wrap:focus-within {
        outline-color: color-mix(in srgb, var(--misty-danger-text) 80%, transparent);
      }

      /* Flat, because it cannot be edited, but with the text as legible as in an editable field. */
      :host([readonly]) .wrap {
        --_line: transparent;
        background: var(--misty-fill-1);
      }

      :host(:disabled) .wrap {
        --_line: transparent;
        background: var(--misty-fill-1);
      }

      input {
        width: 100%;
        height: 36px;
        padding: 0 var(--misty-space-3);
        border: 0;
        outline: none;
        background: transparent;
        font: inherit;
        font-size: var(--misty-font-size-md);
        color: var(--misty-text-1);
      }

      /* Safari on iOS zooms the page into any focused field with text under 16px. Only iOS supports this property. */
      @supports (-webkit-touch-callout: none) {
        input {
          font-size: max(16px, var(--misty-font-size-md));
        }
      }

      input::placeholder {
        color: var(--misty-text-3);
        opacity: 1;
      }

      input:disabled {
        color: var(--misty-text-4);
        cursor: not-allowed;
      }

      .message {
        font-size: var(--misty-font-size-xs);
        color: var(--misty-text-3);
        padding-left: 2px;
      }

      :host([error]) .message {
        color: var(--misty-danger-text);
        font-weight: var(--misty-font-weight-medium);
      }

      @media (forced-colors: active) {
        :host(:disabled) .wrap { border-color: GrayText; }
      }
    `,
  ];

  static shadowRootOptions = { ...MistyFormControl.shadowRootOptions, delegatesFocus: true };

  constructor() {
    super();
    /**
     * Visible label, linked to the field
     * @type {string}
     */
    this.label = '';
    /** @type {string} */
    this.placeholder = '';
    /** @type {string} */
    this.value = '';
    /**
     * Help text under the field
     * @type {string}
     */
    this.helper = '';
    /**
     * Error message. It replaces the help text and makes the field invalid.
     * @type {string | null}
     */
    this.error = null;
    /**
     * Type of the native input
     * @type {'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | (string & {})}
     */
    this.type = 'text';
    /** @type {boolean} */
    this.required = false;
    /**
     * Same as the native attribute
     * @type {string | null | undefined}
     */
    this.autocomplete = undefined;
    /**
     * The value can be focused, copied and sent, but not edited. It is not validated.
     * @type {boolean}
     */
    this.readOnly = false;
    /**
     * Same as the native attribute
     * @type {number | null | undefined}
     */
    this.minLength = undefined;
    /**
     * Same as the native attribute
     * @type {number | null | undefined}
     */
    this.maxLength = undefined;
    /**
     * Regular expression that the whole value must match
     * @type {string | null | undefined}
     */
    this.pattern = undefined;
    /**
     * Lowest value, in numbers and dates
     * @type {string | number | null | undefined}
     */
    this.min = undefined;
    /**
     * Highest value, in numbers and dates
     * @type {string | number | null | undefined}
     */
    this.max = undefined;
    /**
     * Interval between valid values, or `any`
     * @type {string | number | null | undefined}
     */
    this.step = undefined;
    /**
     * Keyboard that phones show
     * @type {'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url' | null | undefined}
     */
    this.inputMode = undefined;
    this._defaultValue = '';
  }

  connectedCallback() {
    super.connectedCallback();
    this._defaultValue = this.getAttribute('value') ?? '';
  }

  get _input() {
    return this.renderRoot.querySelector('input');
  }

  willUpdate(changed) {
    // An empty message means no error, as in `setCustomValidity('')`. The attribute would keep the field red.
    if (this.error === '') this.error = null;
    super.willUpdate(changed);
  }

  updated(changed) {
    super.updated(changed);
    this.linkLabels(this._input);
    this._syncForm();
  }

  _syncForm() {
    this.internals.setFormValue(this.value);
    this._syncValidity();
  }

  _syncValidity() {
    const input = this._input;
    if (!input) return;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, input);
    } else if (input.willValidate && !input.validity.valid) {
      this.internals.setValidity(input.validity, input.validationMessage, input);
    } else {
      this.internals.setValidity({});
    }
  }

  formResetCallback() {
    this.value = this._defaultValue;
  }

  formStateRestoreCallback(state) {
    this.value = state ?? '';
  }

  select() {
    this._input?.select();
  }

  render() {
    const message = this.error || this.helper;
    const invalid = Boolean(this.error);
    return html`
      <div class="field">
        <label for="input" ?hidden=${!this.label}>
          ${this.label}${this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing}
        </label>
        <div class="wrap" part="field">
          <input
            id="input"
            part="input"
            type=${this.type}
            .value=${live(this.value ?? '')}
            placeholder=${this.placeholder || nothing}
            autocomplete=${this.autocomplete ?? nothing}
            ?disabled=${this.isDisabled}
            ?required=${this.required}
            ?readonly=${this.readOnly}
            minlength=${this.minLength ?? nothing}
            maxlength=${this.maxLength ?? nothing}
            pattern=${this.pattern ?? nothing}
            min=${this.min ?? nothing}
            max=${this.max ?? nothing}
            step=${this.step ?? nothing}
            inputmode=${this.inputMode || nothing}
            aria-label=${this.accessibleName ?? nothing}
            aria-invalid=${invalid ? 'true' : 'false'}
            aria-describedby=${message ? 'message' : nothing}
            @input=${this._onInput}
            @change=${this._onChange}
            @keypress=${this._onKeyPress}
          />
        </div>
        <div class="message" id="message" ?hidden=${!message}>${message}</div>
      </div>
    `;
  }

  _onInput(e) {
    e.stopPropagation();
    this.value = e.target.value;
    // Before the event, so its listeners read the new data. Also, an unreadable number leaves `value` as it was: ''.
    this._syncForm();
    this.emit('input');
  }

  _onChange(e) {
    e.stopPropagation();
    this.emit('change');
  }

  /**
   * The native input is not part of the form, so Enter does not submit it. `keypress` is the event browsers use
   * for this: it does not fire while composing text (IME) or if the page cancels `keydown`.
   */
  _onKeyPress(e) {
    if (e.key === 'Enter') submitImplicitly(this.form);
  }
}
