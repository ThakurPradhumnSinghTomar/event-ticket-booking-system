import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import EventList from "./event-list";
import { makeEvent } from "../../test/event-factory";

const props = {
  events: [],
  isLoading: false,
  error: "",
  emptyMessage: "No upcoming events yet.",
  onRetry: vi.fn(),
  onBook: vi.fn(),
};

describe("EventList", () => {
  it("shows a loading state", () => {
    render(<EventList {...props} isLoading />);

    expect(screen.getByRole("status")).toHaveTextContent(/loading events/i);
  });

  it("shows placeholder cards while loading", () => {
    render(<EventList {...props} isLoading />);

    expect(screen.getAllByTestId("skeleton-card").length).toBeGreaterThan(0);
    expect(screen.queryByText(props.emptyMessage)).not.toBeInTheDocument();
  });

  it("shows the empty message when there are no events", () => {
    render(<EventList {...props} />);

    expect(screen.getByRole("status")).toHaveTextContent(props.emptyMessage);
  });

  it("shows the error and lets the user retry", async () => {
    const onRetry = vi.fn();
    render(<EventList {...props} error="Server is down" onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Server is down");
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("renders one card per event, in the order given", () => {
    const events = [
      makeEvent({ id: "1", name: "First" }),
      makeEvent({ id: "2", name: "Second" }),
    ];

    render(<EventList {...props} events={events} />);

    expect(
      screen.getAllByRole("heading").map((heading) => heading.textContent),
    ).toEqual(["First", "Second"]);
  });

  it("passes the chosen event to onBook", async () => {
    const onBook = vi.fn();
    const events = [
      makeEvent({ id: "1", name: "First" }),
      makeEvent({ id: "2", name: "Second" }),
    ];
    render(<EventList {...props} events={events} onBook={onBook} />);

    const second = screen.getByRole("article", { name: "Second" });
    await userEvent.click(within(second).getByRole("button", { name: "Book" }));

    expect(onBook).toHaveBeenCalledExactlyOnceWith(events[1]);
  });

  it("shows an icon with the empty message", () => {
    const { container } = render(
      <EventList {...props} emptyMessage="No events yet." />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No events yet.");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});
