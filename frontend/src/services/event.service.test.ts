import { beforeEach, describe, expect, it, vi } from "vitest";

import api from "../lib/api";
import { listEvents, searchEvents } from "./event.service";

vi.mock("../lib/api", () => ({ default: { get: vi.fn() } }));

const events = [{ id: "e1", name: "Rock Night" }];

describe("Event service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockResolvedValue({ data: { events } });
  });

  it("lists upcoming events", async () => {
    await expect(listEvents()).resolves.toEqual(events);
    expect(api.get).toHaveBeenCalledWith("/events");
  });

  it("searches with the given filters", async () => {
    const filters = {
      name: "rock",
      venue: "Indore",
      category: "CONCERT" as const,
      startDate: "2027-06-01T00:00:00.000Z",
      endDate: "2027-06-30T23:59:59.999Z",
      minPrice: 0,
      maxPrice: 500,
    };

    await expect(searchEvents(filters)).resolves.toEqual(events);
    expect(api.get).toHaveBeenCalledWith("/events/search", {
      params: filters,
    });
  });
});
