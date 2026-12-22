import { LitElement } from 'lit';

/**
 * Base class for form-associated Misty controls.
 * Uses ElementInternals so controls take part in <form> submission, reset,
 * validation and `disabled` propagation from a parent <fieldset>, even though
 * their native elements live inside Shadow DOM.
 */
export class MistyFormControl extends LitElement {
  static formAssociated = true;

  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    _formDisabled: { state: true },
  };

  constructor() {
    super();
    /** @type {ElementInternals} */
    this.internals = this.attachInternals();
    /**
     * Key in the form data
     * @type {string}
     */
    this.name = '';
    /** @type {boolean} */
    this.disabled = false;
    /** @type {boolean} */
    this.required = false;
    this._formDisabled = false;
  }

  /** True when disabled directly or through a disabled <fieldset>. */
  get isDisabled() {
    return this.disabled || this._formDisabled;
  }

  get form() {
    return this.internals.form;
  }

  get validity() {
    return this.internals.validity;
  }

  get validationMessage() {
    return this.internals.validationMessage;
  }

  checkValidity() {
    return this.internals.checkValidity();
  }

  reportValidity() {
    return this.internals.reportValidity();
  }

  formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  /**
   * Dispatches a native-like event that crosses the shadow boundary.
   * @param {string} type
   */
  emit(type) {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  }
}
