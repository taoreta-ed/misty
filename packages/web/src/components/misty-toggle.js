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
      gap: var(--misty-space-3);
      cursor: pointer;
      outline: none;
    }

    :host([disabled]) .control {
      opacity: 0.48;
      cursor: not-allowed;
    }

    .track {
      position: relative;
      width: 46px;
      height: 26px;
      border-radius: var(--misty-radius-pill);
      background: rgba(var(--misty-glass-rgb), max(0.35, calc(var(--misty-glass-opacity-base) - 0.15)));
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(255, 255, 255, calc(var(--misty-glass-border-opacity) * 0.7));
      box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.08);
      transition:
        transform var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        background var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        border-color var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        box-shadow var(--misty-motion-duration-normal) var(--misty-motion-easing-standard);
    }

    .thumb {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.12);
      transition:
        transform var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        background var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        border-color var(--misty-motion-duration-normal) var(--misty-motion-easing-standard);
    }

    .control:hover:not([aria-disabled="true"]) .track {
      transform: translateY(-1px);
    }

    .control:active:not([aria-disabled="true"]) .track {
      transform: translateY(0px);
    }

    :host([checked]) .track {
      background: rgba(var(--misty-accent-rgb), 0.18);
      border-color: rgba(var(--misty-accent-rgb), 0.36);
      box-shadow: 0 0 0 1px rgba(var(--misty-accent-rgb), 0.08);
    }

    :host([checked]) .thumb {
      transform: translateX(20px);
      background: var(--misty-accent-base);
      border-color: transparent;
    }

    .control:focus-visible .track {
      box-shadow:
        0 0 0 3px rgba(var(--misty-accent-rgb), 0.32),
        inset 0 1px 2px rgba(15, 23, 42, 0.12);
    }

    .label-text {
      font-size: var(--misty-font-size-md);
      color: var(--misty-text-primary);
    }

    .label-text:empty {
      display: none;
    }
  </style>
  <div class="control" role="switch" tabindex="0" aria-checked="false">
    <div class="track">
      <div class="thumb"></div>
    </div>
    <span class="label-text" id="label"></span>
  </div>
`;

export class MistyToggle extends HTMLElement {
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
    if (e.key === ' ' || e.key === 'Enter') {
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
