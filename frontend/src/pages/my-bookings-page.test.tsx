import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import MyBookingsPage from "./my-bookings-page";
import { cancelBooking, listMyBookings } from "../services/booking.service";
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

  it("shows placeholder cards while loading", () => {
    vi.mocked(listMyBookings).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getAllByTestId("skeleton-card").length).toBeGreaterThan(0);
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

  it("fades the bookings in one after another", async () => {
    vi.mocked(listMyBookings).mockResolvedValue([
      makeBooking({ id: "b1", event: makeEvent({ id: "e1" }) }),
      makeBooking({ id: "b2", event: makeEvent({ id: "e2" }) }),
    ]);

    renderPage();

    await screen.findAllByRole("article");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item).toHaveClass("anim-fade-up");
    }
    expect(items.map((item) => item.style.animationDelay)).toEqual([
      "0ms",
      "50ms",
    ]);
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
    expect(screen.getByRole("link", { name: "Explore events" })).toHaveClass(
      "press",
    );
  });

  it("shows an icon in the empty bookings state", async () => {
    vi.mocked(listMyBookings).mockResolvedValue([]);

    const { container } = renderPage();

    await screen.findByText("You have no bookings yet.");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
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

  describe("cancelling", () => {
    const cancelButton = () =>
      screen.getByRole("button", {
        name: "Cancel booking for Rock Music Festival",
      });

    async function renderWithBooking() {
      vi.mocked(listMyBookings).mockResolvedValueOnce([makeBooking({ id: "b1" })]);
      renderPage();
      await screen.findByRole("article");
    }

    it("asks first, and leaves the booking alone if the user backs out", async () => {
      await renderWithBooking();
      await userEvent.click(cancelButton());

      expect(
        screen.getByRole("dialog", { name: "Cancel this booking?" }),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Keep booking" }));

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(cancelBooking).not.toHaveBeenCalled();
      expect(cancelButton()).toHaveFocus();
    });

    it("cancels the booking and shows the refreshed list", async () => {
      await renderWithBooking();
      vi.mocked(cancelBooking).mockResolvedValue(
        makeBooking({ status: "CANCELLED" }),
      );
      vi.mocked(listMyBookings).mockResolvedValueOnce([
        makeBooking({ id: "b1", status: "CANCELLED" }),
      ]);
      await userEvent.click(cancelButton());

      await userEvent.click(
        screen.getByRole("button", { name: "Yes, cancel booking" }),
      );

      expect(cancelBooking).toHaveBeenCalledExactlyOnceWith("b1");
      expect(await screen.findByText("Cancelled")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /cancel booking for/i }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/loading your bookings/i)).not.toBeInTheDocument();
    });

    it("shows the failure and the up-to-date booking when it was already cancelled", async () => {
      await renderWithBooking();
      vi.mocked(cancelBooking).mockRejectedValue(
        axiosErrorWithResponse(400, {
          error: {
            code: "BOOKING_ALREADY_CANCELLED",
            message: "Booking is already cancelled",
          },
        }),
      );
      vi.mocked(listMyBookings).mockResolvedValueOnce([
        makeBooking({ id: "b1", status: "CANCELLED" }),
      ]);
      await userEvent.click(cancelButton());

      await userEvent.click(
        screen.getByRole("button", { name: "Yes, cancel booking" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Booking is already cancelled",
      );
      expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    });
  });
});
