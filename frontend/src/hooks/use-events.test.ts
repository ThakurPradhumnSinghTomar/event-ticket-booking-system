import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { useEvents } from "./use-events";
import {
  listEvents,
  searchEvents,
  type EventFilters,
  type EventSummary,
} from "../services/event.service";
import { makeEvent } from "../test/event-factory";
import { axiosErrorWithResponse } from "../test/axios-error";

vi.mock("../services/event.service", () => ({
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

const NO_FILTERS: EventFilters = {};

function renderEvents(filters: EventFilters = NO_FILTERS) {
  return renderHook((current: EventFilters) => useEvents(current), {
    initialProps: filters,
  });
}

describe("useEvents", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("lists upcoming events when there are no filters", async () => {
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);

    const { result } = renderEvents();

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.events).toEqual([makeEvent()]);
    expect(searchEvents).not.toHaveBeenCalled();
  });

  it("searches when a filter is set", async () => {
    vi.mocked(searchEvents).mockResolvedValue([]);
    const filters = { name: "rock" };

    const { result } = renderEvents(filters);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(searchEvents).toHaveBeenCalledWith(filters);
    expect(listEvents).not.toHaveBeenCalled();
  });

  it("reports the backend's error message", async () => {
    vi.mocked(listEvents).mockRejectedValue(
      axiosErrorWithResponse(500, {
        error: { message: "Internal server error" },
      }),
    );

    const { result } = renderEvents();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Internal server error");
    expect(result.current.events).toEqual([]);
  });

  it("loads again on retry", async () => {
    vi.mocked(listEvents)
      .mockRejectedValueOnce(new Error("Boom"))
      .mockResolvedValue([makeEvent()]);
    const { result } = renderEvents();
    await waitFor(() => expect(result.current.error).toBe("Boom"));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.events).toHaveLength(1));
    expect(result.current.error).toBe("");
  });

  it("ignores a slow response for filters that have since changed", async () => {
    let resolveSlow!: (events: EventSummary[]) => void;
    vi.mocked(searchEvents)
      .mockReturnValueOnce(new Promise((resolve) => (resolveSlow = resolve)))
      .mockResolvedValue([makeEvent({ name: "Newer" })]);
    const { result, rerender } = renderEvents({ name: "r" });

    rerender({ name: "ro" });
    await waitFor(() => expect(result.current.events).toHaveLength(1));
    await act(async () => resolveSlow([makeEvent({ name: "Older" })]));

    expect(result.current.events[0].name).toBe("Newer");
  });

  describe("refresh", () => {
    it("fetches fresh events without going back to loading", async () => {
      vi.mocked(listEvents).mockResolvedValueOnce([makeEvent({ seatsAvailable: 5 })]);
      const { result } = renderEvents();
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      vi.mocked(listEvents).mockResolvedValueOnce([makeEvent({ seatsAvailable: 3 })]);
      act(() => result.current.refresh());

      expect(result.current.isLoading).toBe(false);
      expect(result.current.events[0].seatsAvailable).toBe(5);
      await waitFor(() =>
        expect(result.current.events[0].seatsAvailable).toBe(3),
      );
    });

    it("keeps the events on screen when a refresh fails", async () => {
      vi.mocked(listEvents).mockResolvedValueOnce([makeEvent()]);
      const { result } = renderEvents();
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      vi.mocked(listEvents).mockRejectedValueOnce(new Error("offline"));
      await act(async () => result.current.refresh());

      expect(result.current.events).toEqual([makeEvent()]);
      expect(result.current.error).toBe("");
    });

    it("ignores a slow refresh that was overtaken by a newer one", async () => {
      vi.mocked(listEvents).mockResolvedValueOnce([makeEvent()]);
      const { result } = renderEvents();
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      let resolveSlow!: (events: EventSummary[]) => void;
      vi.mocked(listEvents).mockReturnValueOnce(
        new Promise((resolve) => (resolveSlow = resolve)),
      );
      act(() => result.current.refresh());
      vi.mocked(listEvents).mockResolvedValueOnce([makeEvent({ seatsAvailable: 1 })]);
      act(() => result.current.refresh());
      await waitFor(() =>
        expect(result.current.events[0].seatsAvailable).toBe(1),
      );

      await act(async () => resolveSlow([makeEvent({ seatsAvailable: 99 })]));

      expect(result.current.events[0].seatsAvailable).toBe(1);
    });
  });
});
