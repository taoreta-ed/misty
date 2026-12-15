import { MistyFormControl } from './form-control.js';

/**
 * Shared behaviour for binary controls (toggle, checkbox):
 * checked state, keyboard handling, ARIA, form value and required validation.
 * Subclasses render an element with `class="control"` and `role` set.
 */
export class MistyCheckable extends MistyFormControl {
  static properties = {
    checked: { type: Boolean, reflect: true },
    label: {},
    value: {},
  };

  /** Keys that toggle the control. Switches also accept Enter. */
  static toggleKeys = [' '];

  constructor() {
    super();
    this.checked = false;
    this.label = '';
    this.value = 'on';
    this._defaultChecked = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this._defaultChecked = this.hasAttribute('checked');
  }

  get missingMessage() {
    return 'Marca esta opción para continuar.';
  }

  updated(changed) {
    super.updated(changed);
    if (changed.has('checked') || changed.has('value') || changed.has('required')) {
      this.internals.setFormValue(this.checked ? this.value : null, String(this.checked));
      const anchor = this.renderRoot.querySelector('.control');
      if (this.required && !this.checked) {
        this.internals.setValidity({ valueMissing: true }, this.missingMessage, anchor ?? undefined);
      } else {
        this.internals.setValidity({});
      }
    }
  }

  formResetCallback() {
    this.checked = this._defaultChecked;
  }

  formStateRestoreCallback(state) {
    this.checked = state === 'true';
  }

  /** Flips the state as if the user clicked; fires `input` and `change`. */
  toggle() {
    if (this.isDisabled) return;
    this.checked = !this.checked;
    this.onUserToggle?.();
    this.emit('input');
    this.emit('change');
  }

  focus(options) {
    this.renderRoot.querySelector('.control')?.focus(options);
  }

  handleKeyDown(e) {
    if (this.constructor.toggleKeys.includes(e.key)) {
      e.preventDefault();
      this.toggle();
    }
  }
}
