import { describe, expect, it } from "vitest";

import motionCss from "./motion.css?raw";
import indexCss from "./index.css?raw";

// jsdom cannot run CSS animations, so this pins down what the stylesheet must
// define. The React code that uses these classes is tested separately.

function block(source: string, header: RegExp): string {
  const start = source.search(header);
  expect(start, `missing ${header}`).toBeGreaterThanOrEqual(0);

  let depth = 0;
  for (let index = source.indexOf("{", start); index < source.length; index++) {
    if (source[index] === "{") depth++;
    if (source[index] === "}" && --depth === 0) {
      return source.slice(start, index + 1);
    }
  }

  throw new Error(`unterminated ${header}`);
}

describe("motion stylesheet", () => {
  it("is loaded by the app stylesheet", () => {
    expect(indexCss).toMatch(/@import\s+["']\.\/motion\.css["']/);
  });

  it.each([
    "fade-in",
    "fade-out",
    "fade-up",
    "pop-in",
    "pop-out",
    "toast-in",
    "toast-out",
    "page-in",
    "page-out",
    "ripple",
  ])("defines the %s keyframes", (name) => {
    expect(motionCss).toMatch(new RegExp(`@keyframes ${name}\\s*\\{`));
  });

  it.each([
    "anim-fade-in",
    "anim-fade-out",
    "anim-fade-up",
    "anim-pop-in",
    "anim-pop-out",
    "anim-toast-in",
    "anim-toast-out",
    "anim-page-in",
    "anim-page-out",
    "lift",
    "press",
  ])("defines the .%s class", (name) => {
    expect(motionCss).toMatch(new RegExp(`\\.${name}\\b[^{]*\\{`));
  });

  it("shrinks buttons and press targets while they are pressed", () => {
    const rule = block(motionCss, /button:not\(:disabled\):active/);

    expect(rule).toContain(".press:active");
    expect(rule).toMatch(/transform:\s*scale\(/);
  });

  it("lifts cards on hover, only on devices that can hover", () => {
    const query = block(motionCss, /@media \(hover: hover\)/);

    expect(query).toContain(".lift:hover");
    expect(query).toMatch(/translateY\(-/);
  });

  it("plays the ripple from the click position", () => {
    const rule = block(motionCss, /\.is-rippling::after/);

    expect(rule).toMatch(/animation:\s*ripple/);
    expect(motionCss).toContain("--ripple-x");
    expect(motionCss).toContain("--ripple-y");
    expect(motionCss).toContain("--ripple-radius");
  });

  it("switches animations and transitions off for reduced motion", () => {
    const rule = block(motionCss, /@media \(prefers-reduced-motion: reduce\)/);

    expect(rule).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(rule).toMatch(/animation-delay:\s*0ms\s*!important/);
    expect(rule).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
  });

  it("puts component styles in a layer so Tailwind utilities can override them", () => {
    expect(motionCss).toMatch(/@layer components\s*\{/);
  });
});
