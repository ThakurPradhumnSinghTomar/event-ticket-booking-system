import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Modal from "./modal";

function Harness({ canClose = true }: { canClose?: boolean }) {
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
          <button>First</button>
          <button>Last</button>
        </Modal>
      )}
    </>
  );
}

async function openModal(canClose = true) {
  const user = userEvent.setup();
  render(<Harness canClose={canClose} />);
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
});
