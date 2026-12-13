import { BASE_RESET, glassSurfaceRules } from '../styles/shared.js';

const TEMPLATE = document.createElement('template');
TEMPLATE.innerHTML = `
  <style>
    ${BASE_RESET}

    :host {
      display: block;
      border-radius: var(--misty-radius-md);
      transition:
        transform var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        box-shadow var(--misty-motion-duration-normal) var(--misty-motion-easing-standard),
        background var(--misty-motion-duration-normal) var(--misty-motion-easing-standard);
      ${glassSurfaceRules(2)}
    }

    :host([elevation="1"]) {
      ${glassSurfaceRules(1)}
    }

    :host([elevation="2"]) {
      ${glassSurfaceRules(2)}
    }

    :host([elevation="3"]) {
      ${glassSurfaceRules(3)}
    }

    :host([padding="none"]) .surface-inner { padding: 0; }
    :host([padding="sm"]) .surface-inner { padding: var(--misty-space-3); }
    :host(:not([padding])),
    :host([padding="md"]) .surface-inner { padding: var(--misty-space-5); }
    :host([padding="lg"]) .surface-inner { padding: var(--misty-space-6); }

    :host([interactive]) {
      cursor: pointer;
    }

    :host([interactive]:hover) {
      transform: translateY(-2px);
      background: rgba(var(--misty-glass-rgb), min(0.95, calc(var(--misty-glass-opacity-base) + 0.08)));
      box-shadow:
        0 var(--misty-elevation-3-ambient-y) var(--misty-elevation-3-ambient-blur) rgba(15, 23, 42, calc(var(--misty-elevation-3-ambient-alpha) * var(--misty-glass-shadow-strength))),
        0 var(--misty-elevation-3-contact-y) var(--misty-elevation-3-contact-blur) rgba(15, 23, 42, calc(var(--misty-elevation-3-contact-alpha) * var(--misty-glass-shadow-strength))),
        inset 0 1px 0 rgba(255, 255, 255, min(1, calc(var(--misty-glass-specular-opacity) * 1.1))),
        0 0 0 1px rgba(15, 23, 42, 0.08);
    }

    :host([interactive]:active) {
      transform: translateY(0px);
    }

    .surface-inner {
      position: relative;
      border-radius: inherit;
    }
  </style>
  <div class="surface-inner">
    <slot></slot>
  </div>
`;

export class MistySurface extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
  }
}
