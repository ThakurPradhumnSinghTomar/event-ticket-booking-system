import { vi } from "vitest";

const original = Object.getOwnPropertyDescriptor(window, "matchMedia");

/**
 * Pretends the user does (true) or does not (false) prefer reduced motion.
 * test/setup.ts calls this with true before every test so animations are
 * instant; call it with false in tests that exercise them.
 */
export function mockReducedMotion(reduce: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduce : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

/** Simulates a browser that has no matchMedia at all. */
export function removeMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: undefined,
  });
}

/** Puts back the matchMedia that jsdom provides. */
export function restoreMatchMedia() {
  if (original) {
    Object.defineProperty(window, "matchMedia", original);
  }
}
