import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import EventCard from "./event-card";
import { formatEventDate } from "../../lib/format";
import { makeEvent } from "../../test/event-factory";

describe("EventCard", () => {
  it("shows the event details", () => {
    const event = makeEvent();

    render(<EventCard event={event} onBook={vi.fn()} />);

    const card = screen.getByRole("article", { name: "Rock Music Festival" });
    for (const text of [
      "EVT-ROCK",
      "Indore Stadium",
      "Concert",
      formatEventDate(event.startsAt),
      "₹499",
      "100 seats available",
    ]) {
      expect(card).toHaveTextContent(text);
    }
    expect(card.querySelector("time")).toHaveAttribute(
      "datetime",
      event.startsAt,
    );
  });

  it("uses the singular for one remaining seat", () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 1 })} onBook={vi.fn()} />);

    expect(screen.getByText("1 seat available")).toBeInTheDocument();
  });

  it("says when an event is sold out", () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });

  it("offers an enabled Book button that opens booking for the event", async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    const button = screen.getByRole("button", { name: "Book" });
    expect(button).toBeEnabled();
    await userEvent.click(button);

    expect(onBook).toHaveBeenCalledExactlyOnceWith(event);
  });
});
