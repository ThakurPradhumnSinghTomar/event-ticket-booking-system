import { afterEach, describe, expect, it } from "vitest";

import {
  EXIT_DURATION_MS,
  MAX_STAGGER_MS,
  STAGGER_STEP_MS,
  prefersReducedMotion,
  staggerDelay,
} from "./motion";
import motionCss from "../motion.css?raw";
import {
  mockReducedMotion,
  removeMatchMedia,
  restoreMatchMedia,
} from "../test/match-media";

describe("staggerDelay", () => {
  it("starts at zero and grows by one step per item", () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(1)).toBe(STAGGER_STEP_MS);
    expect(staggerDelay(3)).toBe(3 * STAGGER_STEP_MS);
  });

  it("stops growing so long lists do not wait", () => {
    expect(staggerDelay(1000)).toBe(MAX_STAGGER_MS);
  });
});

describe("prefersReducedMotion", () => {
  afterEach(restoreMatchMedia);

  it("assumes yes when the browser cannot say", () => {
    removeMatchMedia();

    expect(prefersReducedMotion()).toBe(true);
  });

  it("is true when the user asked for less motion", () => {
    mockReducedMotion(true);

    expect(prefersReducedMotion()).toBe(true);
  });

  it("is false when the user did not", () => {
    mockReducedMotion(false);

    expect(prefersReducedMotion()).toBe(false);
  });
});

describe("EXIT_DURATION_MS", () => {
  it("matches the exit duration in the stylesheet", () => {
    expect(motionCss).toContain(`--motion-exit: ${EXIT_DURATION_MS}ms;`);
  });
});
