import { BASE_RESET } from '../styles/shared.js';

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <style>
    ${BASE_RESET}

    :host {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 10px;
      border-radius: var(--misty-radius-pill);
      font-size: var(--misty-font-size-xs);
      font-weight: var(--misty-font-weight-semibold);
      letter-spacing: 0.015em;
      -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
      box-shadow:
        0 1px 3px rgba(15, 23, 42, calc(0.08 * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, var(--misty-glass-specular-opacity));
    }

    :host(:not([variant])),
    :host([variant="neutral"]) {
      color: var(--misty-text-secondary);
      background: rgba(var(--misty-glass-rgb), var(--misty-glass-opacity-base));
      border: 1px solid rgba(15, 23, 42, 0.12);
    }

    :host([variant="accent"]) {
      color: color-mix(in srgb, var(--misty-accent-base) 78%, #0F172A);
      background: rgba(var(--misty-accent-rgb), 0.16);
      border: 1px solid rgba(var(--misty-accent-rgb), 0.30);
    }

    :host([variant="success"]) {
      color: #065F46;
      background: rgba(var(--misty-color-status-success-rgb), 0.16);
      border: 1px solid rgba(var(--misty-color-status-success-rgb), 0.30);
    }

    :host([variant="warning"]) {
      color: #92400E;
      background: rgba(var(--misty-color-status-warning-rgb), 0.18);
      border: 1px solid rgba(var(--misty-color-status-warning-rgb), 0.32);
    }

    :host([variant="danger"]) {
      color: #991B1B;
      background: rgba(var(--misty-color-status-danger-rgb), 0.16);
      border: 1px solid rgba(var(--misty-color-status-danger-rgb), 0.30);
    }
  </style>
  <slot></slot>
`;

export class MistyBadge extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
  }
}
