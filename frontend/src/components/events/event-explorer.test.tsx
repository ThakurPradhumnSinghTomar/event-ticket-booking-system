import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import EventExplorer from "./event-explorer";
import { listEvents, searchEvents } from "../../services/event.service";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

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
});
