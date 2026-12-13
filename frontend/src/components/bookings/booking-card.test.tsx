import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import BookingCard from "./booking-card";
import { formatEventDate } from "../../lib/format";
import { makeBooking } from "../../test/booking-factory";
import { makeEvent } from "../../test/event-factory";

describe("BookingCard", () => {
  it("shows the event, tickets, total and status", () => {
    const booking = makeBooking({ tickets: 2, totalPrice: "998" });

    render(<BookingCard booking={booking} />);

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
    render(<BookingCard booking={makeBooking({ tickets: 1 })} />);

    expect(screen.getByText("1 ticket")).toBeInTheDocument();
  });

  it("marks a cancelled booking", () => {
    render(<BookingCard booking={makeBooking({ status: "CANCELLED" })} />);

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByText("Confirmed")).not.toBeInTheDocument();
  });

  it("says when the organizer cancelled the event", () => {
    const event = makeEvent({ status: "CANCELLED" });

    render(<BookingCard booking={makeBooking({ event })} />);

    expect(
      screen.getByText("Event cancelled by organizer"),
    ).toBeInTheDocument();
    // A "Confirmed" badge beside that notice would contradict it.
    expect(screen.queryByText("Confirmed")).not.toBeInTheDocument();
  });

  it("does not show the organizer notice for an active event", () => {
    render(<BookingCard booking={makeBooking()} />);

    expect(
      screen.queryByText("Event cancelled by organizer"),
    ).not.toBeInTheDocument();
  });
});
