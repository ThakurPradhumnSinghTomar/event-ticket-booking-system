import { useLayoutEffect, type RefObject } from "react";

import { EXIT_DURATION_MS, prefersReducedMotion } from "../lib/motion";

interface ExitGhostOptions {
  /** Animation class for the copy, such as `anim-fade-out`. */
  className: string;
  /** Animates one element inside the copy differently. */
  part?: { selector: string; className: string };
  /** Keep the copy at the element's place on the page (for in-flow content). */
  anchored?: boolean;
}

/** Enter animations would replay on a copy, so they are taken off it. */
function stripEnterAnimations(root: HTMLElement) {
  for (const element of [root, ...root.querySelectorAll("[class]")]) {
    const classes = (element.getAttribute("class") ?? "")
      .split(/\s+/)
      .filter((name) => name && !name.startsWith("anim-"));

    element.setAttribute("class", classes.join(" "));
  }
}

/**
 * Plays an exit animation for an element React has already removed.
 *
 * Parents unmount components the moment their state changes, so the component
 * cannot delay its own removal. Instead, when the element really leaves the
 * page, a short-lived, inert copy is left in its place to fade out.
 */
export function useExitGhost(
  ref: RefObject<HTMLElement | null>,
  { className, part, anchored = false }: ExitGhostOptions,
) {
  const partSelector = part?.selector;
  const partClassName = part?.className;

  useLayoutEffect(() => {
    const node = ref.current;

    if (!node) {
      return;
    }

    return () => {
      if (prefersReducedMotion()) {
        return;
      }

      // Copy it now, while it is still on the page and laid out.
      const ghost = node.cloneNode(true) as HTMLElement;
      const rect = node.getBoundingClientRect();

      queueMicrotask(() => {
        // Still on the page means this was not a removal (StrictMode runs
        // cleanups on purpose in development).
        if (node.isConnected) {
          return;
        }

        stripEnterAnimations(ghost);
        ghost.removeAttribute("id");
        ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
        ghost.setAttribute("aria-hidden", "true");
        ghost.setAttribute("inert", "");
        ghost.setAttribute("data-exit-ghost", "");
        ghost.style.pointerEvents = "none";
        ghost.classList.add(className);

        if (partSelector && partClassName) {
          ghost.querySelector(partSelector)?.classList.add(partClassName);
        }

        if (anchored) {
          ghost.style.position = "absolute";
          ghost.style.top = `${rect.top + window.scrollY}px`;
          ghost.style.left = `${rect.left + window.scrollX}px`;
          ghost.style.width = `${rect.width}px`;
          ghost.style.margin = "0";
        }

        document.body.append(ghost);
        setTimeout(() => ghost.remove(), EXIT_DURATION_MS + 60);
      });
    };
  }, [ref, className, partSelector, partClassName, anchored]);
}
