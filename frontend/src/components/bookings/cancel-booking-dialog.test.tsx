import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CancelBookingDialog from "./cancel-booking-dialog";
import { cancelBooking } from "../../services/booking.service";
import { makeBooking } from "../../test/booking-factory";

vi.mock("../../services/booking.service", () => ({ cancelBooking: vi.fn() }));

function renderDialog() {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  const view = render(
    <CancelBookingDialog
      booking={makeBooking({ id: "b1", tickets: 2 })}
      onClose={onClose}
      onRefresh={onRefresh}
    />,
  );

  return { ...view, onClose, onRefresh, user: userEvent.setup() };
}

const confirm = () =>
  screen.getByRole("button", { name: "Yes, cancel booking" });

describe("CancelBookingDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("asks for confirmation and describes the booking", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog", { name: "Cancel this booking?" });
    expect(dialog).toHaveTextContent("Rock Music Festival");
    expect(dialog).toHaveTextContent("2 tickets");
    expect(cancelBooking).not.toHaveBeenCalled();
  });

  it("keeps the booking when the user backs out", async () => {
    const { user, onClose, onRefresh } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Keep booking" }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onRefresh).not.toHaveBeenCalled();
    expect(cancelBooking).not.toHaveBeenCalled();
  });

  it("cancels the booking, closes and refreshes the list", async () => {
    vi.mocked(cancelBooking).mockResolvedValue(
      makeBooking({ status: "CANCELLED" }),
    );
    const { user, onClose, onRefresh } = renderDialog();

    await user.click(confirm());

    expect(cancelBooking).toHaveBeenCalledExactlyOnceWith("b1");
    expect(onClose).toHaveBeenCalledOnce();
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  describe("while the request is in progress", () => {
    async function startCancelling() {
      let resolve!: (booking: ReturnType<typeof makeBooking>) => void;
      vi.mocked(cancelBooking).mockReturnValue(
        new Promise((done) => (resolve = done)),
      );
      const view = renderDialog();

      await view.user.dblClick(confirm());

      return { ...view, resolve };
    }

    it("cancels once however many times confirm is clicked", async () => {
      await startCancelling();

      expect(cancelBooking).toHaveBeenCalledOnce();
    });

    it("disables both buttons and ignores Escape", async () => {
      const { user, onClose } = await startCancelling();

      expect(
        screen.getByRole("button", { name: "Cancelling..." }),
      ).toBeDisabled();
      expect(screen.getByRole("button", { name: "Keep booking" })).toBeDisabled();
      await user.keyboard("{Escape}");
      expect(onClose).not.toHaveBeenCalled();
    });

    it("closes once the request succeeds", async () => {
      const { onClose, resolve } = await startCancelling();

      await act(async () => resolve(makeBooking({ status: "CANCELLED" })));

      expect(onClose).toHaveBeenCalledOnce();
    });
  });
});
