import { useEffect } from "react";

import { prefersReducedMotion } from "../lib/motion";

/** Slightly longer than the 520ms ripple animation in motion.css. */
const RIPPLE_CLEANUP_MS = 600;

const TARGETS = "button, .press";

/**
 * Plays a ripple from the pointer position on any button or `.press` element.
 * One document listener serves the whole app, so components stay unaware.
 * The animation itself lives in motion.css.
 */
export function useClickRipple() {
  useEffect(() => {
    const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

    function startRipple(event: PointerEvent) {
      if (
        prefersReducedMotion() ||
        (event.pointerType === "mouse" && event.button !== 0) ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const target = event.target.closest<HTMLElement>(TARGETS);

      if (
        !target ||
        (target instanceof HTMLButtonElement && target.disabled) ||
        target.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }

      const rect = target.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      // The distance to the farthest corner, so the ripple fills the target.
      const radius = Math.ceil(
        Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)),
      );

      target.style.setProperty("--ripple-x", `${x}px`);
      target.style.setProperty("--ripple-y", `${y}px`);
      target.style.setProperty("--ripple-radius", `${radius}px`);

      // Removing the class first lets a quick second press replay the animation.
      target.classList.remove("is-rippling");
      void target.offsetWidth;
      target.classList.add("is-rippling");

      clearTimeout(timers.get(target));
      timers.set(
        target,
        setTimeout(
          () => target.classList.remove("is-rippling"),
          RIPPLE_CLEANUP_MS,
        ),
      );
    }

    document.addEventListener("pointerdown", startRipple);

    return () => document.removeEventListener("pointerdown", startRipple);
  }, []);
}
