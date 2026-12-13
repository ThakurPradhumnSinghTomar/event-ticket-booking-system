import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Modal from "./modal";
import { mockReducedMotion } from "../../test/match-media";

function Harness({
  canClose = true,
  autoFocusChild = false,
}: {
  canClose?: boolean;
  autoFocusChild?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open</button>
      {isOpen && (
        <Modal
          title="Confirm"
          canClose={canClose}
          onClose={() => setIsOpen(false)}
        >
          {autoFocusChild && <input aria-label="Field" autoFocus />}
          <button>First</button>
          <button>Last</button>
        </Modal>
      )}
    </>
  );
}

async function openModal(canClose = true, autoFocusChild = false) {
  const user = userEvent.setup();
  render(<Harness canClose={canClose} autoFocusChild={autoFocusChild} />);
  await user.click(screen.getByRole("button", { name: "Open" }));
  return user;
}

describe("Modal", () => {
  it("is a modal dialog named by its title", async () => {
    await openModal();

    const dialog = screen.getByRole("dialog", { name: "Confirm" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("moves focus into the dialog when it opens", async () => {
    await openModal();

    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to what opened it", async () => {
    const user = await openModal();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  it("stays open on Escape while it cannot be closed", async () => {
    const user = await openModal(false);

    await user.keyboard("{Escape}");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps Tab focus inside the dialog", async () => {
    const user = await openModal();

    await user.tab();
    expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
  });

  it("returns focus to what opened it even when a child takes focus on mount", async () => {
    const user = await openModal(true, true);
    expect(screen.getByLabelText("Field")).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  describe("motion", () => {
    beforeEach(() => {
      mockReducedMotion(false);
    });

    afterEach(() => {
      document.querySelectorAll("[data-exit-ghost]").forEach((el) => el.remove());
    });

    it("fades the backdrop in and pops the dialog in", async () => {
      await openModal();

      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveClass("anim-pop-in");
      expect(dialog.parentElement).toHaveClass("anim-fade-in");
    });

    it("leaves a fading copy behind when it closes", async () => {
      const user = await openModal();

      await act(async () => {
        await user.keyboard("{Escape}");
      });

      const ghost = document.querySelector("[data-exit-ghost]");
      expect(ghost).toHaveTextContent("Confirm");
      expect(ghost).toHaveClass("anim-fade-out");
      expect(ghost?.querySelector('[role="dialog"]')).toHaveClass(
        "anim-pop-out",
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("leaves no copy behind for reduced motion", async () => {
      mockReducedMotion(true);
      const user = await openModal();

      await act(async () => {
        await user.keyboard("{Escape}");
      });

      expect(document.querySelector("[data-exit-ghost]")).toBeNull();
    });
  });
});
