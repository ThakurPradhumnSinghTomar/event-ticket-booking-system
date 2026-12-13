import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import BookingCard from "./booking-card";
import { formatEventDate } from "../../lib/format";
import { makeBooking } from "../../test/booking-factory";
import { makeEvent } from "../../test/event-factory";

describe("BookingCard", () => {
  it("shows the event, tickets, total and status", () => {
    const booking = makeBooking({ tickets: 2, totalPrice: "998" });

    render(<BookingCard booking={booking} onCancel={vi.fn()} />);

    const card = screen.getByRole("article", { name: "Rock Music Festival" });
    for (const text of [
      "Indore Stadium",
      formatEventDate(booking.event.startsAt),
      "2 tickets",
      "₹998",
      "Confirmed",
    ]) {
      expect(card).toHaveTextContent(text);
    }
    expect(card.querySelector("time")).toHaveAttribute(
      "datetime",
      booking.event.startsAt,
    );
  });

  it("uses the singular for one ticket", () => {
    render(<BookingCard booking={makeBooking({ tickets: 1 })} onCancel={vi.fn()} />);

    expect(screen.getByText("1 ticket")).toBeInTheDocument();
  });

  it("marks a cancelled booking", () => {
    render(<BookingCard
        booking={makeBooking({ status: "CANCELLED" })}
        onCancel={vi.fn()}
      />);

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByText("Confirmed")).not.toBeInTheDocument();
  });

  it("says when the organizer cancelled the event", () => {
    const event = makeEvent({ status: "CANCELLED" });

    render(<BookingCard booking={makeBooking({ event })} onCancel={vi.fn()} />);

    expect(
      screen.getByText("Event cancelled by organizer"),
    ).toBeInTheDocument();
    // A "Confirmed" badge beside that notice would contradict it.
    expect(screen.queryByText("Confirmed")).not.toBeInTheDocument();
  });

  it("does not show the organizer notice for an active event", () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} />);

    expect(
      screen.queryByText("Event cancelled by organizer"),
    ).not.toBeInTheDocument();
  });

  describe("Cancel button", () => {
    const cancelButton = () =>
      screen.queryByRole("button", {
        name: "Cancel booking for Rock Music Festival",
      });

    it("asks to cancel a confirmed booking for an upcoming event", async () => {
      const onCancel = vi.fn();
      const booking = makeBooking();
      render(<BookingCard booking={booking} onCancel={onCancel} />);

      await userEvent.click(cancelButton()!);

      expect(onCancel).toHaveBeenCalledExactlyOnceWith(booking);
    });

    it("is offered even when the organizer cancelled the event", () => {
      const event = makeEvent({ status: "CANCELLED" });

      render(<BookingCard booking={makeBooking({ event })} onCancel={vi.fn()} />);

      expect(cancelButton()).toBeInTheDocument();
    });

    it("is not offered for a booking that is already cancelled", () => {
      render(
        <BookingCard
          booking={makeBooking({ status: "CANCELLED" })}
          onCancel={vi.fn()}
        />,
      );

      expect(cancelButton()).not.toBeInTheDocument();
    });

    it("is not offered once the event has started", () => {
      const event = makeEvent({ startsAt: "2020-01-01T10:00:00.000Z" });

      render(<BookingCard booking={makeBooking({ event })} onCancel={vi.fn()} />);

      expect(cancelButton()).not.toBeInTheDocument();
    });
  });

  it("lifts on hover", () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} />);

    expect(screen.getByRole("article")).toHaveClass("lift");
  });
});
