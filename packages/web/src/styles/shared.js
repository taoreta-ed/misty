/**
 * Shared CSS helpers for Misty Web Components (Shadow DOM).
 * Consumes `--misty-*` CSS custom properties so live calibration updates propagate immediately.
 */

export const BASE_RESET = `
  *, *::before, *::after {
    box-sizing: border-box;
  }

  :host {
    font-family: var(--misty-font-family-sans);
    color: var(--misty-text-primary);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
`;

/**
 * Generates elevation + dense frosted glass CSS rules for a target selector.
 * Combines Aero-style top specular rim & outer glass edge with Material multi-layer shadows.
 */
export function glassSurfaceRules(level = 2) {
  const opacityExpr =
    level === 1
      ? 'max(0.40, calc(var(--misty-glass-opacity-base) - 0.10))'
      : level === 3
        ? 'min(0.95, calc(var(--misty-glass-opacity-base) + 0.12))'
        : 'var(--misty-glass-opacity-base)';

  const ambientY = `var(--misty-elevation-${level}-ambient-y)`;
  const ambientBlur = `var(--misty-elevation-${level}-ambient-blur)`;
  const ambientAlpha = `calc(var(--misty-elevation-${level}-ambient-alpha) * var(--misty-glass-shadow-strength))`;

  const contactY = `var(--misty-elevation-${level}-contact-y)`;
  const contactBlur = `var(--misty-elevation-${level}-contact-blur)`;
  const contactAlpha = `calc(var(--misty-elevation-${level}-contact-alpha) * var(--misty-glass-shadow-strength))`;

  const specularAlpha =
    level === 1
      ? 'calc(var(--misty-glass-specular-opacity) * 0.75)'
      : level === 3
        ? 'min(1, calc(var(--misty-glass-specular-opacity) * 1.1))'
        : 'var(--misty-glass-specular-opacity)';

  return `
    background: rgba(var(--misty-glass-rgb), ${opacityExpr});
    -webkit-backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
    backdrop-filter: blur(var(--misty-glass-blur)) saturate(var(--misty-glass-saturate));
    border: 1px solid rgba(255, 255, 255, var(--misty-glass-border-opacity));
    box-shadow:
      0 ${ambientY} ${ambientBlur} rgba(15, 23, 42, ${ambientAlpha}),
      0 ${contactY} ${contactBlur} rgba(15, 23, 42, ${contactAlpha}),
      inset 0 1px 0 rgba(255, 255, 255, ${specularAlpha}),
      0 0 0 1px rgba(15, 23, 42, 0.06);
  `;
}
