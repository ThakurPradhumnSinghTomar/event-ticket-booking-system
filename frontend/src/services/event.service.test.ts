import { beforeEach, describe, expect, it, vi } from "vitest";

import api from "../lib/api";
import {
  addSeats,
  cancelEvent,
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  type EventInput,
} from "./event.service";

vi.mock("../lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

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

  describe("admin actions", () => {
    const input: EventInput = {
      code: "EVT-ROCK",
      name: "Rock Night",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: "2027-06-15T13:00:00.000Z",
      price: 499,
      seatsAvailable: 100,
    };
    const event = { id: "e1", ...input };

    it("creates an event", async () => {
      vi.mocked(api.post).mockResolvedValue({ data: { event } });

      await expect(createEvent(input)).resolves.toEqual(event);
      expect(api.post).toHaveBeenCalledWith("/events", input);
    });

    it("updates an event", async () => {
      vi.mocked(api.put).mockResolvedValue({ data: { event } });

      await expect(updateEvent("e1", input)).resolves.toEqual(event);
      expect(api.put).toHaveBeenCalledWith("/events/e1", input);
    });

    it("cancels an event", async () => {
      const cancelled = { ...event, status: "CANCELLED" };
      vi.mocked(api.delete).mockResolvedValue({ data: { event: cancelled } });

      await expect(cancelEvent("e1")).resolves.toEqual(cancelled);
      expect(api.delete).toHaveBeenCalledWith("/events/e1");
    });

    it("adds seats to an event", async () => {
      vi.mocked(api.post).mockResolvedValue({ data: { event } });

      await expect(addSeats("e1", 25)).resolves.toEqual(event);
      expect(api.post).toHaveBeenCalledWith("/events/e1/add-seats", {
        seats: 25,
      });
    });
  });
});
