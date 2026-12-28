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

/**
 * Frosted glass material: apply the `.glass` class and set `--_surface` / `--_shadow`.
 *
 * Nesting: the slot inside a glass layer sets `--_misty-nested-alpha`, which slotted
 * content inherits. A glass layer inside another one therefore scales its surface alpha
 * by `--misty-glass-nested` and drops its own backdrop-filter, because stacked translucent
 * layers otherwise add up to an almost opaque white. Top-level glass never inherits these
 * variables and keeps its full alpha and blur.
 */
export const glass = css`
  .glass {
    background: color-mix(
      in srgb,
      var(--_surface, var(--misty-surface-2)) var(--_misty-nested-alpha, 100%),
      transparent
    );
    -webkit-backdrop-filter: var(--_misty-nested-filter, var(--misty-glass-effect-filter));
    backdrop-filter: var(--_misty-nested-filter, var(--misty-glass-effect-filter));
    border: 1px solid var(--misty-glass-effect-edge);
    box-shadow: var(--_shadow, none), inset 0 1px 0 var(--misty-glass-effect-highlight), 0 0 0 1px var(--misty-glass-effect-outline);
  }

  .glass slot {
    --_misty-nested-alpha: calc(var(--misty-glass-nested) * 100%);
    /* The parent already blurs the page. A second backdrop-filter would only capture the
       parent's milky fill and paint it again, doubling the white. */
    --_misty-nested-filter: none;
  }
`;

/**
 * Focus ring used by every interactive element: `outline: var(--_focus-ring)` with
 * `outline-offset: var(--_focus-gap)`. The gap separates it from solid accent controls. It is an outline and
 * not a shadow because high contrast modes remove shadows.
 */
export const focusRing = css`
  :host {
    --_focus-ring: 3px solid var(--misty-focus-ring);
    --_focus-gap: 2px;
  }
`;
