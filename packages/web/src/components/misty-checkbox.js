import { BASE_RESET } from '../styles/shared.js';

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <style>
    ${BASE_RESET}

    :host {
      display: inline-flex;
      align-items: center;
      user-select: none;
    }

    .control {
      display: inline-flex;
      align-items: center;
      gap: var(--misty-space-2);
      cursor: pointer;
      outline: none;
    }

    :host([disabled]) .control {
      opacity: 0.48;
      cursor: not-allowed;
    }

    .box {
      width: 20px;
      height: 20px;
      border-radius: 5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(var(--misty-glass-rgb), max(0.35, calc(var(--misty-glass-opacity-base) - 0.15)));
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(255, 255, 255, calc(var(--misty-glass-border-opacity) * 0.7));
      box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.10);
      transition:
        transform var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        background var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        border-color var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        box-shadow var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
    }

    .control:hover:not([aria-disabled="true"]) .box {
      transform: translateY(-1px);
    }

    .control:active:not([aria-disabled="true"]) .box {
      transform: translateY(0px);
    }

    svg {
      width: 13px;
      height: 13px;
      stroke: color-mix(in srgb, var(--misty-accent-base) 78%, #0F172A);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: none;
      stroke-dasharray: 20;
      stroke-dashoffset: 20;
      transition: stroke-dashoffset var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
    }

    :host([checked]) .box {
      background: rgba(var(--misty-accent-rgb), 0.18);
      border-color: rgba(var(--misty-accent-rgb), 0.38);
      box-shadow: 0 0 0 1px rgba(var(--misty-accent-rgb), 0.08);
    }

    :host([checked]) svg {
      stroke-dashoffset: 0;
    }

    .control:focus-visible .box {
      box-shadow: 0 0 0 3px rgba(var(--misty-accent-rgb), 0.32);
    }

    .label-text {
      font-size: var(--misty-font-size-md);
      color: var(--misty-text-primary);
    }

    .label-text:empty {
      display: none;
    }
  </style>
  <div class="control" role="checkbox" tabindex="0" aria-checked="false">
    <span class="box">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <polyline points="3.2 8.5 6.6 11.8 12.8 4.4"></polyline>
      </svg>
    </span>
    <span class="label-text" id="label"></span>
  </div>
`;

export class MistyCheckbox extends HTMLElement {
  static get observedAttributes() {
    return ['checked', 'label', 'disabled'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
    this._control = this.shadowRoot.querySelector('.control');
    this._label = this.shadowRoot.getElementById('label');
    this._toggle = this._toggle.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  connectedCallback() {
    this._sync();
    this._control.addEventListener('click', this._toggle);
    this._control.addEventListener('keydown', this._onKeyDown);
  }

  disconnectedCallback() {
    this._control.removeEventListener('click', this._toggle);
    this._control.removeEventListener('keydown', this._onKeyDown);
  }

  attributeChangedCallback() {
    if (this._control) this._sync();
  }

  get checked() {
    return this.hasAttribute('checked');
  }

  set checked(val) {
    if (val) this.setAttribute('checked', '');
    else this.removeAttribute('checked');
  }

  _toggle() {
    if (this.hasAttribute('disabled')) return;
    this.checked = !this.checked;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  _onKeyDown(e) {
    if (e.key === ' ') {
      e.preventDefault();
      this._toggle();
    }
  }

  _sync() {
    const isChecked = this.hasAttribute('checked');
    const isDisabled = this.hasAttribute('disabled');
    this._control.setAttribute('aria-checked', String(isChecked));
    this._control.setAttribute('aria-disabled', String(isDisabled));
    this._control.tabIndex = isDisabled ? -1 : 0;
    this._label.textContent = this.getAttribute('label') || '';
  }
}
