import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import MyBookingsPage from "./my-bookings-page";
import { listMyBookings } from "../services/booking.service";
import { axiosErrorWithResponse } from "../test/axios-error";
import { makeBooking } from "../test/booking-factory";
import { makeEvent } from "../test/event-factory";

vi.mock("../services/booking.service", () => ({
  listMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  );
}

describe("MyBookingsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows a loading state first", () => {
    vi.mocked(listMyBookings).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      screen.getByRole("heading", { name: "My Bookings" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading your bookings...",
    );
  });

  it("lists the bookings in the order given", async () => {
    vi.mocked(listMyBookings).mockResolvedValue([
      makeBooking({ id: "b2", event: makeEvent({ id: "e2", name: "Newer" }) }),
      makeBooking({ id: "b1", event: makeEvent({ id: "e1", name: "Older" }) }),
    ]);

    renderPage();

    await screen.findAllByRole("article");
    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["Newer", "Older"]);
  });

  it("invites the user to explore events when there are no bookings", async () => {
    vi.mocked(listMyBookings).mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText("You have no bookings yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explore events" }),
    ).toHaveAttribute("href", "/");
  });

  it("shows the error and lets the user retry", async () => {
    vi.mocked(listMyBookings)
      .mockRejectedValueOnce(
        axiosErrorWithResponse(500, { error: { message: "Server is down" } }),
      )
      .mockResolvedValueOnce([makeBooking()]);
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Server is down",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
