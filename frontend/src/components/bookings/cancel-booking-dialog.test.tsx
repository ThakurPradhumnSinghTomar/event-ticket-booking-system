import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToastProvider } from "../../context/toast-context";

import CancelBookingDialog from "./cancel-booking-dialog";
import { cancelBooking } from "../../services/booking.service";
import {
  axiosErrorWithResponse,
  axiosNetworkError,
} from "../../test/axios-error";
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

  describe("when cancelling fails", () => {
    async function failWith(error: unknown) {
      vi.mocked(cancelBooking).mockRejectedValue(error);
      const view = renderDialog();
      await view.user.click(confirm());
      await screen.findByRole("alert");
      return view;
    }

    it("shows the backend message, stays open and refreshes the list", async () => {
      const { onClose, onRefresh } = await failWith(
        axiosErrorWithResponse(400, {
          error: {
            code: "BOOKING_ALREADY_CANCELLED",
            message: "Booking is already cancelled",
          },
        }),
      );

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Booking is already cancelled",
      );
      expect(onRefresh).toHaveBeenCalledOnce();
      expect(onClose).not.toHaveBeenCalled();
    });

    it.each([
      "BOOKING_ALREADY_CANCELLED",
      "EVENT_ALREADY_STARTED",
      "BOOKING_NOT_FOUND",
      "FORBIDDEN",
    ])("offers no retry after %s", async (code) => {
      await failWith(axiosErrorWithResponse(400, { error: { code, message: "No" } }));

      expect(
        screen.queryByRole("button", { name: "Yes, cancel booking" }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Close" })).toBeEnabled();
    });

    it("lets the user try again after a network failure", async () => {
      await failWith(axiosNetworkError());

      expect(screen.getByRole("alert")).toHaveTextContent(
        /unable to reach the server/i,
      );
      expect(confirm()).toBeEnabled();
      expect(
        screen.getByRole("button", { name: "Keep booking" }),
      ).toBeEnabled();
    });
  });
});

describe("CancelBookingDialog toast", () => {
  it("announces that the booking was cancelled", async () => {
    vi.resetAllMocks();
    vi.mocked(cancelBooking).mockResolvedValue(
      makeBooking({ status: "CANCELLED" }),
    );
    render(
      <ToastProvider>
        <CancelBookingDialog
          booking={makeBooking({ id: "b1" })}
          onClose={vi.fn()}
          onRefresh={vi.fn()}
        />
      </ToastProvider>,
    );

    await userEvent.setup().click(confirm());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Booking cancelled.",
    );
  });
});
