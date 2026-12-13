import { BASE_RESET } from '../styles/shared.js';

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <style>
    ${BASE_RESET}

    :host {
      display: inline-block;
    }

    button {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--misty-space-2);
      border-radius: var(--misty-radius-sm);
      font-family: inherit;
      font-weight: var(--misty-font-weight-medium);
      letter-spacing: 0.01em;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        transform var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        box-shadow var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        background var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        border-color var(--misty-motion-duration-fast) var(--misty-motion-easing-standard),
        opacity var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
    }

    /* Sizes */
    :host([size="sm"]) button {
      height: 30px;
      padding: 0 var(--misty-space-3);
      font-size: var(--misty-font-size-xs);
    }

    :host(:not([size])) button,
    :host([size="md"]) button {
      height: 38px;
      padding: 0 var(--misty-space-4);
      font-size: var(--misty-font-size-md);
    }

    :host([size="lg"]) button {
      height: 46px;
      padding: 0 var(--misty-space-6);
      font-size: var(--misty-font-size-lg);
    }

    /* Variant: Primary (Aero tinted luminous glass + Material elevation) */
    :host(:not([variant])) button,
    :host([variant="primary"]) button {
      color: var(--misty-text-on-accent);
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 52%, rgba(0, 0, 0, 0.06) 100%),
        rgba(var(--misty-accent-rgb), 0.90);
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(255, 255, 255, 0.35);
      box-shadow:
        0 4px 12px rgba(var(--misty-accent-rgb), calc(0.28 * var(--misty-glass-shadow-strength))),
        0 1px 3px rgba(15, 23, 42, calc(0.16 * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.72));
    }

    :host(:not([variant])) button:hover:not(:disabled),
    :host([variant="primary"]) button:hover:not(:disabled) {
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.06) 52%, rgba(0, 0, 0, 0.04) 100%),
        rgba(var(--misty-accent-rgb), 0.98);
      transform: translateY(-1px);
      box-shadow:
        0 6px 16px rgba(var(--misty-accent-rgb), calc(0.36 * var(--misty-glass-shadow-strength))),
        0 2px 4px rgba(15, 23, 42, calc(0.18 * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.85));
    }

    /* Variant: Glass (dense frosted white glass) */
    :host([variant="glass"]) button {
      color: var(--misty-text-primary);
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0) 60%),
        rgba(var(--misty-glass-rgb), var(--misty-glass-opacity-base));
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(255, 255, 255, var(--misty-glass-border-opacity));
      box-shadow:
        0 var(--misty-elevation-1-ambient-y) var(--misty-elevation-1-ambient-blur) rgba(15, 23, 42, calc(var(--misty-elevation-1-ambient-alpha) * var(--misty-glass-shadow-strength))),
        0 var(--misty-elevation-1-contact-y) var(--misty-elevation-1-contact-blur) rgba(15, 23, 42, calc(var(--misty-elevation-1-contact-alpha) * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, var(--misty-glass-specular-opacity)),
        0 0 0 1px rgba(15, 23, 42, 0.08);
    }

    :host([variant="glass"]) button:hover:not(:disabled) {
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.05) 60%),
        rgba(var(--misty-glass-rgb), min(0.95, calc(var(--misty-glass-opacity-base) + 0.10)));
      transform: translateY(-1px);
      box-shadow:
        0 var(--misty-elevation-2-ambient-y) var(--misty-elevation-2-ambient-blur) rgba(15, 23, 42, calc(var(--misty-elevation-2-ambient-alpha) * var(--misty-glass-shadow-strength))),
        0 var(--misty-elevation-2-contact-y) var(--misty-elevation-2-contact-blur) rgba(15, 23, 42, calc(var(--misty-elevation-2-contact-alpha) * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, min(1, calc(var(--misty-glass-specular-opacity) * 1.1))),
        0 0 0 1px rgba(15, 23, 42, 0.10);
    }

    /* Variant: Ghost */
    :host([variant="ghost"]) button {
      color: var(--misty-text-secondary);
      background: transparent;
      border: 1px solid transparent;
      box-shadow: none;
    }

    :host([variant="ghost"]) button:hover:not(:disabled) {
      color: var(--misty-text-primary);
      background: rgba(var(--misty-glass-rgb), max(0.35, calc(var(--misty-glass-opacity-base) - 0.25)));
      border-color: rgba(255, 255, 255, calc(var(--misty-glass-border-opacity) * 0.7));
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.6)),
        0 0 0 1px rgba(15, 23, 42, 0.05);
    }

    button:active:not(:disabled) {
      transform: translateY(0px) scale(0.985);
    }

    button:focus-visible {
      outline: none;
      box-shadow:
        0 0 0 3px rgba(var(--misty-accent-rgb), 0.35),
        0 2px 6px rgba(15, 23, 42, 0.14);
    }

    button:disabled {
      opacity: 0.48;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    /* Material tactile ripple */
    .ripple {
      position: absolute;
      border-radius: 50%;
      transform: scale(0);
      pointer-events: none;
      background: rgba(255, 255, 255, 0.45);
      animation: misty-ripple 520ms cubic-bezier(0.2, 0, 0, 1) forwards;
    }

    :host([variant="glass"]) .ripple,
    :host([variant="ghost"]) .ripple {
      background: rgba(var(--misty-accent-rgb), 0.22);
    }

    @keyframes misty-ripple {
      to {
        transform: scale(2.8);
        opacity: 0;
      }
    }
  </style>
  <button type="button" part="button">
    <slot></slot>
  </button>
`;

export class MistyButton extends HTMLElement {
  static get observedAttributes() {
    return ['disabled', 'type'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
    this._button = this.shadowRoot.querySelector('button');
    this._onPointerDown = this._onPointerDown.bind(this);
  }

  connectedCallback() {
    this._syncAttributes();
    this._button.addEventListener('pointerdown', this._onPointerDown);
  }

  disconnectedCallback() {
    this._button.removeEventListener('pointerdown', this._onPointerDown);
  }

  attributeChangedCallback() {
    if (this._button) this._syncAttributes();
  }

  _syncAttributes() {
    this._button.disabled = this.hasAttribute('disabled');
    this._button.type = this.getAttribute('type') || 'button';
  }

  _onPointerDown(e) {
    if (this._button.disabled) return;
    const rect = this._button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    this._button.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  }
}
