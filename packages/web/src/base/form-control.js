import { LitElement, isServer } from 'lit';

/** Text of a <label>, without the content of the control it may wrap. */
function labelText(label, control) {
  const filter = (node) => {
    if (node === control) return NodeFilter.FILTER_REJECT;
    return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
  };
  const walker = document.createTreeWalker(label, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, filter);
  let text = '';
  while (walker.nextNode()) text += walker.currentNode.nodeValue;
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Base class for form-associated Misty controls.
 * Uses ElementInternals so controls take part in <form> submission, reset,
 * validation and `disabled` propagation from a parent <fieldset>, even though
 * their native elements live inside Shadow DOM.
 *
 * Members that start with `_` are private. The protected ones are for subclasses.
 * @attr {string} aria-label - accessible name, for controls without a visible label
 */
export class MistyFormControl extends LitElement {
  static formAssociated = true;

  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    // Takes over the native property: the element that gets the focus needs the name, not the host.
    ariaLabel: { attribute: 'aria-label', reflect: true },
    _formDisabled: { state: true },
  };

  constructor() {
    super();
    /**
     * @protected
     * @type {ElementInternals}
     */
    this.internals = this.attachInternals();
    /**
     * Key in the form data
     * @type {string}
     */
    this.name = '';
    /** @type {boolean} */
    this.disabled = false;
    this._formDisabled = false;
    /**
     * External <label> elements that name the control
     * @type {HTMLLabelElement[]}
     */
    this._labels = [];
    // Nothing tells when a <label> is added or edited later.
    this.addEventListener('focusin', () => {
      if (!this.namesItself) this.requestUpdate();
    });
  }

  connectedCallback() {
    super.connectedCallback();
    // The <label> may come after the control in a page that is still loading.
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.requestUpdate(), { once: true });
    }
  }

  /**
   * Whether the control has a name of its own. An external <label> then only activates it.
   * @protected
   */
  get namesItself() {
    return Boolean(this.ariaLabel || /** @type {any} */ (this).label);
  }

  /**
   * `aria-label` for the inner control: the one on the host or, without it, the text of the external labels.
   * @protected
   */
  get accessibleName() {
    return this.ariaLabel || this._labels.map((label) => labelText(label, this)).join(' ') || undefined;
  }

  /**
   * Points the inner control to the external labels, so its name follows their text. Browsers that cannot
   * reference elements across the shadow boundary use the copy in `accessibleName`, and so does a control inside
   * its own label: the browser would read the label with everything in the control, and repeat the name.
   * @protected
   * @param {Element | null} control
   */
  linkLabels(control) {
    if (control && 'ariaLabelledByElements' in control) {
      const linkable = this._labels.length > 0 && !this._labels.some((label) => label.contains(this));
      control.ariaLabelledByElements = linkable ? this._labels : null;
    }
  }

  /**
   * True when disabled directly or through a disabled <fieldset>. From outside, use `matches(':disabled')`.
   * @protected
   */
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
    if (isServer) return;
    if (changed.has('disabled')) this.toggleAttribute('disabled', Boolean(this.disabled));
    this._labels = this.namesItself ? [] : /** @type {HTMLLabelElement[]} */ ([...(this.internals.labels ?? [])]);
  }

  formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  /**
   * Dispatches a native-like event that crosses the shadow boundary.
   * @protected
   * @param {string} type
   */
  emit(type) {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  }
}
