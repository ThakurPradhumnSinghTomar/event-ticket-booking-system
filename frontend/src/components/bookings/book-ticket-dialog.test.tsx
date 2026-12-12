import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import BookTicketDialog from "./book-ticket-dialog";
import { bookEvent } from "../../services/booking.service";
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
});
