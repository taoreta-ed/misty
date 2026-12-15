import { css } from 'lit';

/**
 * Shared Lit styles for Misty components.
 * Components read only semantic `--misty-*` tokens, so live calibration on :root
 * (and future themes) propagate through every Shadow DOM.
 */

export const reset = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  :host {
    font-family: var(--misty-font-family-sans);
    color: var(--misty-text-1);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  [hidden] {
    display: none !important;
  }
`;

/** Standard transition list; elements opt in with `transition: var(--_transition)`. */
export const motion = css`
  :host {
    --_ease: var(--misty-motion-easing-standard);
    --_fast: var(--misty-motion-duration-fast);
    --_normal: var(--misty-motion-duration-normal);
    --_transition: background-color var(--_fast) var(--_ease), border-color var(--_fast) var(--_ease),
      box-shadow var(--_fast) var(--_ease), color var(--_fast) var(--_ease), opacity var(--_fast) var(--_ease);
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      --_fast: 0ms;
      --_normal: 0ms;
    }
  }
`;

/** Frosted glass material: apply the `.glass` class and set `--_surface` / `--_shadow`. */
export const glass = css`
  .glass {
    background: var(--_surface, var(--misty-surface-2));
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border: 1px solid var(--misty-glass-effect-edge);
    box-shadow: var(--_shadow, none), inset 0 1px 0 var(--misty-glass-effect-highlight), 0 0 0 1px var(--misty-glass-effect-outline);
  }
`;

/** Focus ring used by every interactive control. */
export const focusRing = css`
  :host {
    --_focus-ring: 0 0 0 3px var(--misty-focus-ring);
  }
`;
