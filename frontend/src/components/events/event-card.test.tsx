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

  it.each([
    ["sold out", { seatsAvailable: 0 }, "No seats left to book"],
    [
      "already started",
      { startsAt: "2020-01-01T10:00:00.000Z" },
      "This event has already started",
    ],
    ["cancelled", { status: "CANCELLED" as const }, "This event was cancelled"],
  ])(
    "disables Book with a visible reason when the event is %s",
    async (_name, overrides, reason) => {
      const onBook = vi.fn();
      render(<EventCard event={makeEvent(overrides)} onBook={onBook} />);

      const button = screen.getByRole("button", { name: "Book" });
      expect(button).toBeDisabled();
      expect(screen.getByText(reason)).toBeVisible();
      expect(button).toHaveAccessibleDescription(reason);

      await userEvent.click(button);
      expect(onBook).not.toHaveBeenCalled();
    },
  );

  it("badges a cancelled event", () => {
    render(
      <EventCard event={makeEvent({ status: "CANCELLED" })} onBook={vi.fn()} />,
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
  });

  it("does not badge or explain an event that can be booked", () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.queryByText("Cancelled")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book" })).not.toHaveAccessibleDescription();
  });

  describe("admin controls", () => {
    const adminActions = () => ({
      onEdit: vi.fn(),
      onAddSeats: vi.fn(),
      onCancelEvent: vi.fn(),
    });

    it("are hidden unless admin actions are provided", () => {
      render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

      for (const name of [/^edit/i, /add seats/i, /cancel event/i]) {
        expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
      }
    });

    it("offer edit, add seats and cancel event for the event", async () => {
      const actions = adminActions();
      const event = makeEvent();
      render(<EventCard event={event} onBook={vi.fn()} admin={actions} />);

      await userEvent.click(
        screen.getByRole("button", { name: "Edit Rock Music Festival" }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Add seats to Rock Music Festival" }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Cancel event Rock Music Festival" }),
      );

      expect(actions.onEdit).toHaveBeenCalledExactlyOnceWith(event);
      expect(actions.onAddSeats).toHaveBeenCalledExactlyOnceWith(event);
      expect(actions.onCancelEvent).toHaveBeenCalledExactlyOnceWith(event);
    });

    it("are hidden for an event that is already cancelled", () => {
      render(
        <EventCard
          event={makeEvent({ status: "CANCELLED" })}
          onBook={vi.fn()}
          admin={adminActions()}
        />,
      );

      expect(
        screen.queryByRole("button", { name: /^edit/i }),
      ).not.toBeInTheDocument();
    });
  });

  it("lifts on hover without a transition that would override the lift", () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("lift");
    expect(card).not.toHaveClass("transition-colors");
  });
});
