import { vi } from "vitest";

const original = Object.getOwnPropertyDescriptor(window, "matchMedia");

/**
 * jsdom has no matchMedia, which the app treats as "reduced motion". Call this
 * to pretend the user does (true) or does not (false) prefer reduced motion.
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

/** Puts jsdom back to having no matchMedia. */
export function restoreMatchMedia() {
  if (original) {
    Object.defineProperty(window, "matchMedia", original);
  } else {
    delete (window as { matchMedia?: unknown }).matchMedia;
  }
}
