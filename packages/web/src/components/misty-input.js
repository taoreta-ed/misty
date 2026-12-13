import { BASE_RESET } from '../styles/shared.js';

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <style>
    ${BASE_RESET}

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
      color: var(--misty-text-secondary);
      padding-left: 2px;
    }

    .input-wrap {
      position: relative;
      border-radius: var(--misty-radius-sm);
      background: rgba(var(--misty-glass-rgb), max(0.50, calc(var(--misty-glass-opacity-base) - 0.08)));
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(15, 23, 42, 0.14);
      box-shadow:
        inset 0 1px 2px rgba(15, 23, 42, 0.08),
        0 1px 0 rgba(255, 255, 255, var(--misty-glass-specular-opacity));
      transition:
        background var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        border-color var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        box-shadow var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
    }

    .input-wrap:focus-within {
      background: rgba(var(--misty-glass-rgb), min(0.96, calc(var(--misty-glass-opacity-base) + 0.16)));
      border-color: rgba(var(--misty-accent-rgb), 0.75);
      box-shadow:
        inset 0 1px 2px rgba(15, 23, 42, 0.04),
        0 0 0 3px rgba(var(--misty-accent-rgb), 0.24),
        0 2px 8px rgba(15, 23, 42, 0.08);
    }

    :host([error]) .input-wrap {
      border-color: rgba(var(--misty-color-status-danger-rgb), 0.75);
    }

    :host([error]) .input-wrap:focus-within {
      box-shadow:
        inset 0 1px 2px rgba(15, 23, 42, 0.04),
        0 0 0 3px rgba(var(--misty-color-status-danger-rgb), 0.22);
    }

    :host([disabled]) .input-wrap {
      opacity: 0.55;
      cursor: not-allowed;
    }

    input {
      width: 100%;
      height: 38px;
      padding: 0 var(--misty-space-3);
      border: 0;
      outline: none;
      background: transparent;
      font-family: inherit;
      font-size: var(--misty-font-size-md);
      color: var(--misty-text-primary);
    }

    input::placeholder {
      color: var(--misty-text-muted);
    }

    input:disabled {
      cursor: not-allowed;
    }

    .message {
      font-size: var(--misty-font-size-xs);
      color: var(--misty-text-muted);
      padding-left: 2px;
      min-height: 16px;
    }

    :host([error]) .message {
      color: var(--misty-color-status-danger);
      font-weight: var(--misty-font-weight-medium);
    }

    [hidden] {
      display: none !important;
    }
  </style>
  <div class="field">
    <label id="label"></label>
    <div class="input-wrap">
      <input id="input" />
    </div>
    <div class="message" id="message"></div>
  </div>
`;

export class MistyInput extends HTMLElement {
  static get observedAttributes() {
    return ['label', 'placeholder', 'value', 'helper', 'error', 'disabled', 'type'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
    this._label = this.shadowRoot.getElementById('label');
    this._input = this.shadowRoot.getElementById('input');
    this._message = this.shadowRoot.getElementById('message');
  }

  connectedCallback() {
    this._sync();
    this._input.addEventListener('input', () => {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    this._input.addEventListener('change', () => {
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    });
  }

  attributeChangedCallback() {
    if (this._input) this._sync();
  }

  get value() {
    return this._input.value;
  }

  set value(val) {
    this._input.value = val ?? '';
  }

  _sync() {
    const labelText = this.getAttribute('label');
    this._label.textContent = labelText || '';
    this._label.hidden = !labelText;

    this._input.placeholder = this.getAttribute('placeholder') || '';
    this._input.type = this.getAttribute('type') || 'text';
    this._input.disabled = this.hasAttribute('disabled');

    if (this.hasAttribute('value') && this._input.value !== this.getAttribute('value')) {
      this._input.value = this.getAttribute('value') || '';
    }

    const errorText = this.getAttribute('error');
    const helperText = this.getAttribute('helper');
    const msg = errorText || helperText || '';
    this._message.textContent = msg;
    this._message.hidden = !msg;
  }
}
