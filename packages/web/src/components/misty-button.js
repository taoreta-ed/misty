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
      border-radius: var(--misty-radius-lg);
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

    /* Variant: Primary (weightless flat frosted-tinted pill harmonized with badge + ghost:hover) */
    :host(:not([variant])) button,
    :host([variant="primary"]) button {
      color: color-mix(in srgb, var(--misty-accent-base) 78%, #0F172A);
      background: rgba(var(--misty-accent-rgb), 0.16);
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(var(--misty-accent-rgb), 0.30);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.6)),
        0 0 0 1px rgba(var(--misty-accent-rgb), 0.06);
    }

    :host(:not([variant])) button:hover:not(:disabled),
    :host([variant="primary"]) button:hover:not(:disabled) {
      background: rgba(var(--misty-accent-rgb), 0.24);
      border-color: rgba(var(--misty-accent-rgb), 0.42);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.6)),
        0 0 0 1px rgba(var(--misty-accent-rgb), 0.10);
    }

    /* Variant: Glass (airy shadowless frosted glass adopting ghost:hover recipe) */
    :host([variant="glass"]) button {
      color: var(--misty-text-primary);
      background: rgba(var(--misty-glass-rgb), max(0.35, calc(var(--misty-glass-opacity-base) - 0.15)));
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      border: 1px solid rgba(255, 255, 255, calc(var(--misty-glass-border-opacity) * 0.7));
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.6)),
        0 0 0 1px rgba(15, 23, 42, 0.06);
    }

    :host([variant="glass"]) button:hover:not(:disabled) {
      background: rgba(var(--misty-glass-rgb), min(0.75, calc(var(--misty-glass-opacity-base) + 0.08)));
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, calc(var(--misty-glass-specular-opacity) * 0.6)),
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

    button:hover:not(:disabled) {
      transform: translateY(-1px);
    }

    button:active:not(:disabled) {
      transform: translateY(0px);
    }

    button:focus-visible {
      outline: none;
      box-shadow:
        0 0 0 3px rgba(var(--misty-accent-rgb), 0.30),
        0 1px 3px rgba(15, 23, 42, 0.10);
    }

    button:disabled {
      opacity: 0.48;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    /* Gentle tactile ripple */
    .ripple {
      position: absolute;
      border-radius: 50%;
      transform: scale(0);
      pointer-events: none;
      background: rgba(var(--misty-accent-rgb), 0.16);
      animation: misty-ripple 650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    :host([variant="glass"]) .ripple,
    :host([variant="ghost"]) .ripple {
      background: rgba(var(--misty-accent-rgb), 0.12);
    }

    @keyframes misty-ripple {
      to {
        transform: scale(2.2);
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
