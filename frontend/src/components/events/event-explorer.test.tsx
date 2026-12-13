import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import EventExplorer from "./event-explorer";
import {
  addSeats,
  cancelEvent,
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from "../../services/event.service";
import { bookEvent } from "../../services/booking.service";
import { axiosErrorWithResponse } from "../../test/axios-error";
import { makeBooking } from "../../test/booking-factory";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  addSeats: vi.fn(),
  cancelEvent: vi.fn(),
}));

vi.mock("../../services/booking.service", () => ({ bookEvent: vi.fn() }));

async function renderLoaded() {
  const user = userEvent.setup();
  render(<EventExplorer />);
  await screen.findByRole("article");
  return user;
}

describe("EventExplorer", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);
    vi.mocked(searchEvents).mockResolvedValue([]);
  });

  it("searches by name once typing pauses", async () => {
    const user = await renderLoaded();

    await user.type(screen.getByLabelText("Search by name"), "jazz");

    expect(
      await screen.findByText("No events match your filters."),
    ).toBeInTheDocument();
    expect(searchEvents).toHaveBeenCalledOnce();
    expect(searchEvents).toHaveBeenCalledWith({ name: "jazz" });
  });

  it("combines the venue, category, date and price filters", async () => {
    const user = await renderLoaded();

    await user.type(screen.getByLabelText("Venue"), "Indore");
    await user.selectOptions(screen.getByLabelText("Category"), "SPORTS");
    await user.type(screen.getByLabelText("From date"), "2027-06-01");
    await user.type(screen.getByLabelText("To date"), "2027-06-30");
    await user.type(screen.getByLabelText(/min price/i), "100");
    await user.type(screen.getByLabelText(/max price/i), "900");

    await waitFor(() =>
      expect(searchEvents).toHaveBeenLastCalledWith({
        venue: "Indore",
        category: "SPORTS",
        startDate: new Date(2027, 5, 1).toISOString(),
        endDate: new Date(2027, 5, 30, 23, 59, 59, 999).toISOString(),
        minPrice: 100,
        maxPrice: 900,
      }),
    );
  });

  it("returns to the full list when the filters are cleared", async () => {
    const user = await renderLoaded();
    await user.type(screen.getByLabelText("Search by name"), "jazz");
    await screen.findByText("No events match your filters.");

    await user.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(screen.getByLabelText("Search by name")).toHaveValue("");
  });

  it("explains an impossible price range", async () => {
    const user = await renderLoaded();

    await user.type(screen.getByLabelText(/min price/i), "900");
    await user.type(screen.getByLabelText(/max price/i), "100");

    expect(screen.getByRole("alert")).toHaveTextContent(/minimum price/i);
  });

  describe("booking", () => {
    async function renderBookable(seatsAvailable = 5) {
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ seatsAvailable }),
      ]);
      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <EventExplorer />
        </MemoryRouter>,
      );
      await screen.findByRole("article");
      return user;
    }

    it("opens the booking dialog for the chosen event", async () => {
      const user = await renderBookable();

      await user.click(screen.getByRole("button", { name: "Book" }));

      expect(
        screen.getByRole("dialog", { name: "Book tickets" }),
      ).toHaveTextContent("Rock Music Festival");
    });

    it("returns focus to the Book button when the dialog closes", async () => {
      const user = await renderBookable();
      const book = screen.getByRole("button", { name: "Book" });
      await user.click(book);
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      await user.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(book).toHaveFocus();
    });

    it("updates the seat counts after a booking without reloading the list", async () => {
      const user = await renderBookable(5);
      vi.mocked(bookEvent).mockResolvedValue(makeBooking());
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ seatsAvailable: 3 }),
      ]);
      await user.click(screen.getByRole("button", { name: "Book" }));

      await user.click(screen.getByRole("button", { name: "Confirm booking" }));

      expect(await screen.findByText("Booking confirmed")).toBeInTheDocument();
      expect(await screen.findByText("3 seats available")).toBeInTheDocument();
      expect(screen.queryByText(/loading events/i)).not.toBeInTheDocument();
    });

    it("refreshes the seats and the dialog after INSUFFICIENT_SEATS", async () => {
      const user = await renderBookable(5);
      vi.mocked(bookEvent).mockRejectedValue(
        axiosErrorWithResponse(400, {
          error: {
            code: "INSUFFICIENT_SEATS",
            message: "Not enough seats are available",
          },
        }),
      );
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ seatsAvailable: 2 }),
      ]);
      await user.click(screen.getByRole("button", { name: "Book" }));
      await user.clear(screen.getByLabelText("Number of tickets"));
      await user.type(screen.getByLabelText("Number of tickets"), "5");

      await user.click(screen.getByRole("button", { name: "Confirm booking" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Not enough seats are available",
      );
      expect(
        await screen.findByText("Enter a whole number from 1 to 2."),
      ).toBeInTheDocument();
      expect(screen.getByText("2 seats available")).toBeInTheDocument();
    });
  });

  describe("admin tools", () => {
    function renderAsAdmin() {
      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <EventExplorer isAdmin />
        </MemoryRouter>,
      );
      return user;
    }

    it("offers no way to create events to a regular user", async () => {
      await renderLoaded();

      expect(
        screen.queryByRole("button", { name: "Create event" }),
      ).not.toBeInTheDocument();
    });

    it("opens the event form from the Create event button", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");

      await user.click(screen.getByRole("button", { name: "Create event" }));

      expect(
        screen.getByRole("dialog", { name: "Create event" }),
      ).toBeInTheDocument();
    });

    it("shows the new event after it is created", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");
      vi.mocked(createEvent).mockResolvedValue(makeEvent());
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent(),
        makeEvent({ id: "event-2", code: "EVT-JAZZ", name: "Jazz Night" }),
      ]);
      await user.click(screen.getByRole("button", { name: "Create event" }));
      // The filter bar also has a "Venue" field, so look inside the dialog.
      const dialog = screen.getByRole("dialog", { name: "Create event" });
      await user.type(within(dialog).getByLabelText("Event code"), "EVT-JAZZ");
      await user.type(
        within(dialog).getByLabelText("Event name"),
        "Jazz Night",
      );
      await user.type(within(dialog).getByLabelText("Venue"), "Blue Hall");
      fireEvent.change(within(dialog).getByLabelText("Date and time"), {
        target: { value: "2099-07-01T19:30" },
      });
      await user.type(within(dialog).getByLabelText("Ticket price (₹)"), "750");
      await user.type(within(dialog).getByLabelText("Seats available"), "120");

      await user.click(
        within(dialog).getByRole("button", { name: "Create event" }),
      );

      expect(
        await screen.findByRole("article", { name: "Jazz Night" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("gives a regular user no admin actions on the cards", async () => {
      await renderLoaded();

      expect(
        screen.queryByRole("button", { name: "Edit Rock Music Festival" }),
      ).not.toBeInTheDocument();
    });

    it("edits an event from its card and shows the change", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");
      vi.mocked(updateEvent).mockResolvedValue(makeEvent());
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ name: "Rock Fest Reloaded" }),
      ]);

      await user.click(
        screen.getByRole("button", { name: "Edit Rock Music Festival" }),
      );
      const dialog = screen.getByRole("dialog", { name: "Edit event" });
      expect(within(dialog).getByLabelText("Event name")).toHaveValue(
        "Rock Music Festival",
      );
      const name = within(dialog).getByLabelText("Event name");
      await user.clear(name);
      await user.type(name, "Rock Fest Reloaded");
      await user.click(
        within(dialog).getByRole("button", { name: "Save changes" }),
      );

      expect(updateEvent).toHaveBeenCalledWith(
        "event-1",
        expect.objectContaining({ name: "Rock Fest Reloaded" }),
      );
      expect(
        await screen.findByRole("article", { name: "Rock Fest Reloaded" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("adds seats from the card and shows the new seat count", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");
      vi.mocked(addSeats).mockResolvedValue(makeEvent());
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ seatsAvailable: 125 }),
      ]);

      await user.click(
        screen.getByRole("button", {
          name: "Add seats to Rock Music Festival",
        }),
      );
      const dialog = screen.getByRole("dialog", { name: "Add seats" });
      await user.type(within(dialog).getByLabelText("Seats to add"), "25");
      await user.click(
        within(dialog).getByRole("button", { name: "Add seats" }),
      );

      expect(addSeats).toHaveBeenCalledWith("event-1", 25);
      expect(
        await screen.findByText("125 seats available"),
      ).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("asks before cancelling an event, then shows it as cancelled", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");
      vi.mocked(cancelEvent).mockResolvedValue(makeEvent());
      vi.mocked(listEvents).mockResolvedValueOnce([
        makeEvent({ status: "CANCELLED" }),
      ]);

      await user.click(
        screen.getByRole("button", {
          name: "Cancel event Rock Music Festival",
        }),
      );
      expect(cancelEvent).not.toHaveBeenCalled();
      const dialog = screen.getByRole("dialog", { name: "Cancel this event?" });
      await user.click(
        within(dialog).getByRole("button", { name: "Yes, cancel event" }),
      );

      expect(cancelEvent).toHaveBeenCalledWith("event-1");
      expect(await screen.findByText("Cancelled")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("leaves the event alone when the admin keeps it", async () => {
      const user = renderAsAdmin();
      await screen.findByRole("article");

      await user.click(
        screen.getByRole("button", {
          name: "Cancel event Rock Music Festival",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Keep event" }));

      expect(cancelEvent).not.toHaveBeenCalled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
