import { LitElement, isServer } from 'lit';

/**
 * Base class for form-associated Misty controls.
 * Uses ElementInternals so controls take part in <form> submission, reset,
 * validation and `disabled` propagation from a parent <fieldset>, even though
 * their native elements live inside Shadow DOM.
 * @attr {string} aria-label - accessible name, for controls without a visible label
 */
export class MistyFormControl extends LitElement {
  static formAssociated = true;

  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    // Takes over the native property: the element that gets the focus needs the name, not the host.
    ariaLabel: { attribute: 'aria-label', reflect: true },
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

  /**
   * Reflects `disabled` before rendering. The browser answers with `formDisabledCallback`, and Lit's own
   * reflection comes after `render()`: the control would keep the state it had before.
   */
  willUpdate(changed) {
    super.willUpdate(changed);
    if (!isServer && changed.has('disabled')) this.toggleAttribute('disabled', Boolean(this.disabled));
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
