import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import BookTicketDialog from "./book-ticket-dialog";
import { bookEvent } from "../../services/booking.service";
import { axiosErrorWithResponse, axiosNetworkError } from "../../test/axios-error";
import { makeBooking } from "../../test/booking-factory";
import { makeEvent } from "../../test/event-factory";
import type { EventSummary } from "../../services/event.service";

vi.mock("../../services/booking.service", () => ({ bookEvent: vi.fn() }));

function renderDialog(overrides: Partial<EventSummary> = {}) {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  const view = render(
    <MemoryRouter>
      <BookTicketDialog
        event={makeEvent({ price: "499", seatsAvailable: 10, ...overrides })}
        onClose={onClose}
        onRefresh={onRefresh}
      />
    </MemoryRouter>,
  );

  return { ...view, onClose, onRefresh, user: userEvent.setup() };
}

const tickets = () => screen.getByLabelText("Number of tickets");
const total = () => screen.getByText(/^Total/);

describe("BookTicketDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows the event, the unit price and the total for one ticket", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog", { name: "Book tickets" });
    expect(dialog).toHaveTextContent("Rock Music Festival");
    expect(dialog).toHaveTextContent("₹499 per ticket");
    expect(tickets()).toHaveValue(1);
    expect(total()).toHaveTextContent("₹499");
  });

  it("puts focus on the ticket count", () => {
    renderDialog();

    expect(tickets()).toHaveFocus();
  });

  it("updates the total when the count changes", async () => {
    const { user } = renderDialog();

    await user.clear(tickets());
    await user.type(tickets(), "3");

    expect(total()).toHaveTextContent("₹1,497");
  });

  it("steps the count between 1 and the seats available", async () => {
    const { user } = renderDialog({ seatsAvailable: 2 });
    const decrease = screen.getByRole("button", { name: "Decrease tickets" });
    const increase = screen.getByRole("button", { name: "Increase tickets" });

    expect(decrease).toBeDisabled();
    await user.click(increase);
    expect(tickets()).toHaveValue(2);
    expect(increase).toBeDisabled();
    await user.click(decrease);
    expect(tickets()).toHaveValue(1);
  });

  it.each(["", "0", "11", "1.5", "-2"])(
    "rejects %j tickets and explains the allowed range",
    async (value) => {
      const { user } = renderDialog();

      await user.clear(tickets());
      if (value) {
        await user.type(tickets(), value);
      }

      expect(
        screen.getByText("Enter a whole number from 1 to 10."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirm booking" }),
      ).toBeDisabled();
    },
  );

  it("closes without booking", async () => {
    const { user, onClose } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(bookEvent).not.toHaveBeenCalled();
  });

  describe("submitting", () => {
    it("books the chosen tickets and confirms the booking", async () => {
      vi.mocked(bookEvent).mockResolvedValue(
        makeBooking({ tickets: 3, totalPrice: "1497" }),
      );
      const { user } = renderDialog();

      await user.clear(tickets());
      await user.type(tickets(), "3");
      await user.click(screen.getByRole("button", { name: "Confirm booking" }));

      expect(await screen.findByText("Booking confirmed")).toBeInTheDocument();
      expect(bookEvent).toHaveBeenCalledExactlyOnceWith("event-1", 3);
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveTextContent("3 tickets");
      expect(dialog).toHaveTextContent("₹1,497");
    });

    it("asks for the seat counts to be refreshed after booking", async () => {
      vi.mocked(bookEvent).mockResolvedValue(makeBooking());
      const { user, onRefresh } = renderDialog();

      await user.click(screen.getByRole("button", { name: "Confirm booking" }));
      await screen.findByText("Booking confirmed");

      expect(onRefresh).toHaveBeenCalledOnce();
    });

    it("offers My Bookings and closes from the confirmation", async () => {
      vi.mocked(bookEvent).mockResolvedValue(makeBooking());
      const { user, onClose } = renderDialog();

      await user.click(screen.getByRole("button", { name: "Confirm booking" }));

      const done = await screen.findByRole("button", { name: "Done" });
      expect(done).toHaveFocus();
      expect(
        screen.getByRole("link", { name: "View my bookings" }),
      ).toHaveAttribute("href", "/my-bookings");
      expect(
        screen.getByRole("link", { name: "View my bookings" }),
      ).toHaveClass("press");
      await user.click(done);
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe("while the request is in progress", () => {
    async function startBooking() {
      let resolve!: (booking: ReturnType<typeof makeBooking>) => void;
      vi.mocked(bookEvent).mockReturnValue(
        new Promise((done) => (resolve = done)),
      );
      const view = renderDialog();
      const confirm = screen.getByRole("button", { name: "Confirm booking" });

      await view.user.dblClick(confirm);

      return { ...view, resolve };
    }

    it("books once however many times submit is clicked", async () => {
      await startBooking();

      expect(bookEvent).toHaveBeenCalledOnce();
    });

    it("disables submit and the controls that change the booking", async () => {
      await startBooking();

      expect(screen.getByRole("button", { name: "Booking..." })).toBeDisabled();
      expect(tickets()).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Increase tickets" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Decrease tickets" }),
      ).toBeDisabled();
    });

    it("cannot be closed until the request finishes", async () => {
      const { user, onClose, resolve } = await startBooking();

      expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
      await user.keyboard("{Escape}");
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => resolve(makeBooking()));
      expect(await screen.findByText("Booking confirmed")).toBeInTheDocument();
    });
  });

  describe("when booking fails", () => {
    function failWith(code: string, message: string) {
      vi.mocked(bookEvent).mockRejectedValue(
        axiosErrorWithResponse(400, { error: { code, message } }),
      );
    }

    async function submitFailing() {
      const view = renderDialog();
      await view.user.click(
        screen.getByRole("button", { name: "Confirm booking" }),
      );
      await screen.findByRole("alert");
      return view;
    }

    it("shows the backend message and lets the user try again", async () => {
      failWith("INSUFFICIENT_SEATS", "Not enough seats are available");

      await submitFailing();

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Not enough seats are available",
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirm booking" }),
      ).toBeEnabled();
    });

    it.each([
      "INSUFFICIENT_SEATS",
      "BOOKING_UNAVAILABLE",
      "EVENT_NOT_BOOKABLE",
      "EVENT_NOT_FOUND",
    ])("refreshes the seat counts after %s", async (code) => {
      failWith(code, "Nope");

      const { onRefresh } = await submitFailing();

      expect(onRefresh).toHaveBeenCalledOnce();
    });

    it("does not refresh after a failure that says nothing about seats", async () => {
      failWith("VALIDATION_ERROR", "Tickets must be a whole number");

      const { onRefresh } = await submitFailing();

      expect(onRefresh).not.toHaveBeenCalled();
    });

    it("explains a network failure", async () => {
      vi.mocked(bookEvent).mockRejectedValue(axiosNetworkError());

      await submitFailing();

      expect(screen.getByRole("alert")).toHaveTextContent(
        /unable to reach the server/i,
      );
    });
  });

  describe("when the event changes while the dialog is open", () => {
    function rerenderWith(
      view: ReturnType<typeof renderDialog>,
      overrides: Partial<EventSummary>,
    ) {
      view.rerender(
        <MemoryRouter>
          <BookTicketDialog
            event={makeEvent({ price: "499", seatsAvailable: 10, ...overrides })}
            onClose={view.onClose}
            onRefresh={view.onRefresh}
          />
        </MemoryRouter>,
      );
    }

    it("re-checks the count against the new seat total", async () => {
      const view = renderDialog();
      await view.user.clear(tickets());
      await view.user.type(tickets(), "5");

      rerenderWith(view, { seatsAvailable: 3 });

      expect(
        screen.getByText("Enter a whole number from 1 to 3."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirm booking" }),
      ).toBeDisabled();
    });

    it.each([
      ["sold out", { seatsAvailable: 0 }, "No seats left to book"],
      [
        "cancelled",
        { status: "CANCELLED" as const },
        "This event was cancelled",
      ],
      [
        "started",
        { startsAt: "2020-01-01T10:00:00.000Z" },
        "This event has already started",
      ],
    ])("explains when the event becomes %s", (_name, overrides, reason) => {
      const view = renderDialog();

      rerenderWith(view, overrides);

      expect(screen.getByRole("dialog")).toHaveTextContent(reason);
      expect(
        screen.getByRole("button", { name: "Confirm booking" }),
      ).toBeDisabled();
      expect(
        screen.queryByText(/Enter a whole number/),
      ).not.toBeInTheDocument();
    });
  });

  it("disables the steppers when the event cannot be booked", () => {
    renderDialog({ seatsAvailable: 0 });

    expect(
      screen.getByRole("button", { name: "Increase tickets" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Decrease tickets" }),
    ).toBeDisabled();
  });

  it("ties the ticket count message to its field", async () => {
    const { user } = renderDialog();

    await user.clear(tickets());

    expect(tickets()).toBeInvalid();
    expect(tickets()).toHaveAccessibleDescription(
      "Enter a whole number from 1 to 10.",
    );
  });
});
