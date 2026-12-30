/**
 * Part of the window that can be seen, in the coordinates of `getBoundingClientRect()`. On phones, the on-screen
 * keyboard covers the page without changing its size: only the visual viewport tells what is left.
 * @returns {{ top: number, height: number } | null} null when zoomed in: then it is just what the user is looking at
 */
export function visibleArea() {
  const view = window.visualViewport;
  if (!view || Math.abs(view.scale - 1) > 0.01) return null;
  return { top: view.offsetTop, height: view.height };
}
