import { StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";

import { useExitGhost } from "./use-exit-ghost";
import { EXIT_DURATION_MS } from "../lib/motion";
import { mockReducedMotion } from "../test/match-media";

interface PanelProps {
  anchored?: boolean;
  part?: { selector: string; className: string };
}

function Panel({ anchored, part }: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useExitGhost(ref, { className: "anim-fade-out", anchored, part });

  return (
    <div ref={ref} id="panel" className="box anim-fade-in">
      <span id="inner" className="inner anim-pop-in">
        Hello
      </span>
    </div>
  );
}

function Host({ show, ...props }: PanelProps & { show: boolean }) {
  return show ? <Panel {...props} /> : null;
}

const ghost = () => document.querySelector<HTMLElement>("[data-exit-ghost]");

async function removePanel(props: PanelProps = {}) {
  const view = render(<Host show {...props} />);
  await act(async () => view.rerender(<Host show={false} {...props} />));
  return view;
}

describe("useExitGhost", () => {
  beforeEach(() => {
    mockReducedMotion(false);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("leaves a fading copy behind when the element is removed", async () => {
    await removePanel();

    expect(ghost()).toHaveTextContent("Hello");
    expect(ghost()).toHaveClass("anim-fade-out");
  });

  it("makes the copy inert and invisible to assistive technology", async () => {
    await removePanel();

    expect(ghost()).toHaveAttribute("aria-hidden", "true");
    expect(ghost()).toHaveAttribute("inert");
    expect(ghost()!.style.pointerEvents).toBe("none");
  });

  it("does not replay enter animations or repeat ids", async () => {
    await removePanel();

    expect(ghost()).not.toHaveClass("anim-fade-in");
    expect(ghost()).toHaveClass("box");
    expect(ghost()!.querySelector(".inner")).not.toHaveClass("anim-pop-in");
    expect(ghost()!.id).toBe("");
    expect(ghost()!.querySelector("[id]")).toBeNull();
  });

  it("removes the copy once the exit animation is over", async () => {
    await removePanel();

    act(() => void vi.advanceTimersByTime(EXIT_DURATION_MS + 100));

    expect(ghost()).toBeNull();
  });

  it("can animate a part of the copy differently", async () => {
    await removePanel({
      part: { selector: ".inner", className: "anim-pop-out" },
    });

    expect(ghost()!.querySelector(".inner")).toHaveClass("anim-pop-out");
  });

  it("can keep the copy where the element was on the page", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(30, 20, 400, 100),
    );

    await removePanel({ anchored: true });

    expect(ghost()!.style.position).toBe("absolute");
    expect(ghost()!.style.top).toBe("20px");
    expect(ghost()!.style.left).toBe("30px");
    expect(ghost()!.style.width).toBe("400px");
  });

  it("does nothing when the user prefers reduced motion", async () => {
    mockReducedMotion(true);

    await removePanel();

    expect(ghost()).toBeNull();
  });

  it("does not mistake StrictMode's test remount for a removal", async () => {
    await act(async () => {
      render(
        <StrictMode>
          <Host show />
        </StrictMode>,
      );
    });

    expect(ghost()).toBeNull();
  });
});
