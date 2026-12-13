import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToastProvider } from "../../context/toast-context";

import CancelEventDialog from "./cancel-event-dialog";
import { cancelEvent } from "../../services/event.service";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  cancelEvent: vi.fn(),
}));

function renderDialog() {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  render(
    <CancelEventDialog
      event={makeEvent({ id: "e1" })}
      onClose={onClose}
      onRefresh={onRefresh}
    />,
  );

  return { onClose, onRefresh, user: userEvent.setup() };
}

const confirm = () => screen.getByRole("button", { name: "Yes, cancel event" });

describe("CancelEventDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("asks for confirmation and says what cancelling does", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog", { name: "Cancel this event?" });
    expect(dialog).toHaveTextContent("Rock Music Festival");
    expect(dialog).toHaveTextContent(/no new bookings/i);
    expect(dialog).toHaveTextContent(/cannot be edited/i);
    expect(dialog).toHaveTextContent(/existing bookings are not changed/i);
    expect(dialog).toHaveTextContent("Event cancelled by organizer");
    expect(cancelEvent).not.toHaveBeenCalled();
  });

  it("keeps the event when the admin backs out", async () => {
    const { user, onClose, onRefresh } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Keep event" }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onRefresh).not.toHaveBeenCalled();
    expect(cancelEvent).not.toHaveBeenCalled();
  });

  it("cancels the event, closes and refreshes", async () => {
    vi.mocked(cancelEvent).mockResolvedValue(
      makeEvent({ status: "CANCELLED" }),
    );
    const { user, onClose, onRefresh } = renderDialog();

    await user.click(confirm());

    expect(cancelEvent).toHaveBeenCalledExactlyOnceWith("e1");
    expect(onClose).toHaveBeenCalledOnce();
    expect(onRefresh).toHaveBeenCalledOnce();
  });
});

describe("CancelEventDialog toast", () => {
  it("announces that the event was cancelled", async () => {
    vi.resetAllMocks();
    vi.mocked(cancelEvent).mockResolvedValue(
      makeEvent({ status: "CANCELLED" }),
    );
    render(
      <ToastProvider>
        <CancelEventDialog
          event={makeEvent({ id: "e1" })}
          onClose={vi.fn()}
          onRefresh={vi.fn()}
        />
      </ToastProvider>,
    );

    await userEvent.setup().click(confirm());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Event cancelled.",
    );
  });
});
