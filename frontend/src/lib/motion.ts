/** Time between one list item starting to animate in and the next. */
export const STAGGER_STEP_MS = 50;

/** The longest any item waits, so a long list does not feel slow. */
export const MAX_STAGGER_MS = 300;

/** How long exit animations play. Keep equal to --motion-exit in motion.css. */
export const EXIT_DURATION_MS = 180;

/** The animation delay for the item at `index` in a list. */
export function staggerDelay(index: number): number {
  return Math.min(index * STAGGER_STEP_MS, MAX_STAGGER_MS);
}

/**
 * Whether to skip motion. Browsers without matchMedia are treated as wanting
 * reduced motion, which also keeps tests (jsdom has none) instant.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== "function") {
    return true;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
