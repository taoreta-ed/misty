import { MistyFormControl } from './form-control.js';

let nativeMessage;

/** The browser's own "required checkbox" message, in the browser's language. */
function nativeMissingMessage() {
  if (!nativeMessage) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.required = true;
    nativeMessage = input.validationMessage;
  }
  return nativeMessage;
}

/**
 * Shared behaviour for binary controls (toggle, checkbox):
 * checked state, keyboard handling, ARIA, form value and required validation.
 * Subclasses render an element with `class="control"` and `role` set. Clicks are handled on the host.
 * @attr {string} missing-message - replaces the browser's message for a required control
 */
export class MistyCheckable extends MistyFormControl {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    checked: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    label: {},
    value: {},
    // No default in the constructor: subclasses may override it with a getter.
    missingMessage: { attribute: 'missing-message' },
  };

  /**
   * Keys that toggle the control. Switches also accept Enter.
   * @protected
   * @type {string[]}
   */
  static toggleKeys = [' '];

  constructor() {
    super();
    /** @type {boolean} */
    this.checked = false;
    /** @type {boolean} */
    this.required = false;
    /** @type {string} */
    this.label = '';
    /**
     * Sent with `name` while checked
     * @type {string}
     */
    this.value = 'on';
    /**
     * Replaces the browser's message for a required control
     * @type {string | null | undefined}
     */
    this.missingMessage; // only declares the type (see `properties`)
    /** @type {boolean | undefined} */
    this._defaultChecked = undefined;
    // On the host, so `click()` and an external <label> also work.
    this.addEventListener('click', () => this.toggle());
  }

  connectedCallback() {
    super.connectedCallback();
    // Only the first time: `checked` is reflected, so when the element moves the attribute is the current state.
    this._defaultChecked ??= this.hasAttribute('checked');
  }

  /**
   * The name can also come from the content.
   * @protected
   */
  get namesItself() {
    return super.namesItself || Boolean(this.textContent?.trim());
  }

  updated(changed) {
    super.updated(changed);
    this.linkLabels(this.renderRoot.querySelector('.control'));
    if (['checked', 'value', 'required', 'missingMessage'].some((name) => changed.has(name))) {
      this.internals.setFormValue(this.checked ? this.value : null, String(this.checked));
      const anchor = this.renderRoot.querySelector('.control');
      if (this.required && !this.checked) {
        const message = this.missingMessage || nativeMissingMessage();
        this.internals.setValidity({ valueMissing: true }, message, anchor ?? undefined);
      } else {
        this.internals.setValidity({});
      }
    }
  }

  formResetCallback() {
    this.checked = Boolean(this._defaultChecked);
  }

  formStateRestoreCallback(state) {
    this.checked = state === 'true';
  }

  /** Flips the state as if the user clicked; fires `input` and `change`. */
  toggle() {
    if (this.isDisabled) return;
    this.checked = !this.checked;
    this.onUserToggle();
    this.emit('input');
    this.emit('change');
  }

  /**
   * Runs when the user flips the control, before the events.
   * @protected
   */
  onUserToggle() {}

  /** @param {FocusOptions} [options] */
  focus(options) {
    this.renderRoot.querySelector('.control')?.focus(options);
  }

  /**
   * For the `keydown` of the element that gets the focus.
   * @protected
   * @param {KeyboardEvent} e
   */
  handleKeyDown(e) {
    if (this.constructor.toggleKeys.includes(e.key)) {
      e.preventDefault();
      this.toggle();
    }
  }
}
