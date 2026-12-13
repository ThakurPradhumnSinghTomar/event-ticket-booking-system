import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { useClickRipple } from "./use-click-ripple";
import { mockReducedMotion } from "../test/match-media";

function Harness() {
  useClickRipple();

  return (
    <div>
      <button>
        <span>Book</span>
      </button>
      <button disabled>Disabled</button>
      <a className="press" href="#press">
        Press link
      </a>
      <a href="#plain">Plain link</a>
      <p>Some text</p>
    </div>
  );
}

function press(element: Element, clientX = 40, clientY = 10) {
  fireEvent.pointerDown(element, { clientX, clientY });
}

describe("useClickRipple", () => {
  beforeEach(() => {
    mockReducedMotion(false);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts a ripple at the pointer position on a button", () => {
    render(<Harness />);
    const button = screen.getByRole("button", { name: "Book" });
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
      new DOMRect(10, 5, 100, 40),
    );

    press(button);

    expect(button).toHaveClass("is-rippling");
    expect(button.style.getPropertyValue("--ripple-x")).toBe("30px");
    expect(button.style.getPropertyValue("--ripple-y")).toBe("5px");
    // Far enough to reach the corner furthest from the click.
    expect(button.style.getPropertyValue("--ripple-radius")).toBe("79px");
  });

  it("finds the button when something inside it is pressed", () => {
    render(<Harness />);

    press(screen.getByText("Book"));

    expect(screen.getByRole("button", { name: "Book" })).toHaveClass(
      "is-rippling",
    );
  });

  it("ripples links marked as press targets", () => {
    render(<Harness />);

    press(screen.getByRole("link", { name: "Press link" }));

    expect(screen.getByRole("link", { name: "Press link" })).toHaveClass(
      "is-rippling",
    );
  });

  it.each([
    ["a disabled button", () => screen.getByRole("button", { name: "Disabled" })],
    ["an ordinary link", () => screen.getByRole("link", { name: "Plain link" })],
    ["plain text", () => screen.getByText("Some text")],
  ])("does not ripple %s", (_name, find) => {
    render(<Harness />);

    press(find());

    expect(document.querySelector(".is-rippling")).toBeNull();
  });

  it("ends the ripple once it has played, and can start again", () => {
    render(<Harness />);
    const button = screen.getByRole("button", { name: "Book" });

    press(button);
    act(() => void vi.advanceTimersByTime(600));
    expect(button).not.toHaveClass("is-rippling");

    press(button);
    expect(button).toHaveClass("is-rippling");
  });

  it("does nothing when the user prefers reduced motion", () => {
    mockReducedMotion(true);
    render(<Harness />);

    press(screen.getByRole("button", { name: "Book" }));

    expect(document.querySelector(".is-rippling")).toBeNull();
  });

  it("stops listening when unmounted", () => {
    const { unmount } = render(<Harness />);
    const button = screen.getByRole("button", { name: "Book" });
    unmount();
    document.body.append(button);

    press(button);

    expect(button).not.toHaveClass("is-rippling");
  });
});
