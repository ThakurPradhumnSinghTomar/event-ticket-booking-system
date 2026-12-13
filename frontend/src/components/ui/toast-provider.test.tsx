import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "../../context/toast-context";
import { EXIT_DURATION_MS } from "../../lib/motion";
import { mockReducedMotion } from "../../test/match-media";
import { useToast } from "../../context/use-toast";

function Trigger({ tone }: { tone?: "success" | "error" }) {
  const { notify } = useToast();

  return (
    <button type="button" onClick={() => notify("Saved it", tone)}>
      Notify
    </button>
  );
}

function renderWithProvider(tone?: "success" | "error") {
  return render(
    <ToastProvider>
      <Trigger tone={tone} />
    </ToastProvider>,
  );
}

describe("toasts", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces a success message in a polite live region", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderWithProvider("success");
    await user.click(screen.getByRole("button", { name: "Notify" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Saved it");
  });

  it("announces an error message as an alert", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderWithProvider("error");
    await user.click(screen.getByRole("button", { name: "Notify" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Saved it");
  });

  it("removes a toast by itself after a few seconds", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderWithProvider("success");
    await user.click(screen.getByRole("button", { name: "Notify" }));
    expect(screen.getByText("Saved it")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByText("Saved it")).not.toBeInTheDocument();
  });

  it("lets the user dismiss a toast", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderWithProvider("success");
    await user.click(screen.getByRole("button", { name: "Notify" }));
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));

    expect(screen.queryByText("Saved it")).not.toBeInTheDocument();
  });

  it("does nothing when there is no provider", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<Trigger />);

    await expect(
      user.click(screen.getByRole("button", { name: "Notify" })),
    ).resolves.toBeUndefined();
  });

  describe("with motion", () => {
    beforeEach(() => {
      mockReducedMotion(false);
    });

    it("slides a new toast in", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      renderWithProvider("success");
      await user.click(screen.getByRole("button", { name: "Notify" }));

      expect(screen.getByRole("status")).toHaveClass("anim-toast-in");
    });

    it("plays the exit animation before removing a dismissed toast", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderWithProvider("success");
      await user.click(screen.getByRole("button", { name: "Notify" }));

      await user.click(
        screen.getByRole("button", { name: "Dismiss notification" }),
      );

      expect(screen.getByRole("status")).toHaveClass("anim-toast-out");
      act(() => void vi.advanceTimersByTime(EXIT_DURATION_MS));
      expect(screen.queryByText("Saved it")).not.toBeInTheDocument();
    });

    it("plays the exit animation when a toast times out", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderWithProvider("success");
      await user.click(screen.getByRole("button", { name: "Notify" }));

      act(() => void vi.advanceTimersByTime(5000));
      expect(screen.getByRole("status")).toHaveClass("anim-toast-out");

      act(() => void vi.advanceTimersByTime(EXIT_DURATION_MS));
      expect(screen.queryByText("Saved it")).not.toBeInTheDocument();
    });

    it("copes with being dismissed again while it is leaving", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderWithProvider("success");
      await user.click(screen.getByRole("button", { name: "Notify" }));
      const dismiss = screen.getByRole("button", {
        name: "Dismiss notification",
      });

      await user.click(dismiss);
      await user.click(dismiss);
      act(() => void vi.advanceTimersByTime(EXIT_DURATION_MS * 2));

      expect(screen.queryByText("Saved it")).not.toBeInTheDocument();
    });
  });
});
