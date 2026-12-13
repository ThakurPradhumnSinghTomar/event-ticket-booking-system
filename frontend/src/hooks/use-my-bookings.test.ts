import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { useMyBookings } from "./use-my-bookings";
import {
  listMyBookings,
  type BookingWithEvent,
} from "../services/booking.service";
import { axiosErrorWithResponse } from "../test/axios-error";
import { makeBooking } from "../test/booking-factory";

vi.mock("../services/booking.service", () => ({ listMyBookings: vi.fn() }));

async function renderLoaded(bookings = [makeBooking()]) {
  vi.mocked(listMyBookings).mockResolvedValueOnce(bookings);
  const view = renderHook(() => useMyBookings());
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return view;
}

describe("useMyBookings", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("loads the user's bookings", async () => {
    vi.mocked(listMyBookings).mockResolvedValue([makeBooking()]);

    const { result } = renderHook(() => useMyBookings());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.bookings).toEqual([makeBooking()]);
    expect(result.current.error).toBe("");
  });

  it("reports the backend's error message", async () => {
    vi.mocked(listMyBookings).mockRejectedValue(
      axiosErrorWithResponse(500, { error: { message: "Server is down" } }),
    );

    const { result } = renderHook(() => useMyBookings());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Server is down");
    expect(result.current.bookings).toEqual([]);
  });

  it("uses a fallback message when the error has none", async () => {
    vi.mocked(listMyBookings).mockRejectedValue(new Error(""));

    const { result } = renderHook(() => useMyBookings());

    await waitFor(() =>
      expect(result.current.error).toBe("Unable to load your bookings."),
    );
  });

  it("loads again on retry", async () => {
    vi.mocked(listMyBookings).mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useMyBookings());
    await waitFor(() => expect(result.current.error).toBe("offline"));

    vi.mocked(listMyBookings).mockResolvedValueOnce([makeBooking()]);
    act(() => result.current.retry());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("");
    expect(result.current.bookings).toHaveLength(1);
  });

  describe("refresh", () => {
    it("fetches fresh bookings without going back to loading", async () => {
      const { result } = await renderLoaded();

      vi.mocked(listMyBookings).mockResolvedValueOnce([
        makeBooking({ status: "CANCELLED" }),
      ]);
      act(() => result.current.refresh());

      expect(result.current.isLoading).toBe(false);
      expect(result.current.bookings[0].status).toBe("CONFIRMED");
      await waitFor(() =>
        expect(result.current.bookings[0].status).toBe("CANCELLED"),
      );
    });

    it("keeps the bookings on screen when a refresh fails", async () => {
      const { result } = await renderLoaded();

      vi.mocked(listMyBookings).mockRejectedValueOnce(new Error("offline"));
      await act(async () => result.current.refresh());

      expect(result.current.bookings).toEqual([makeBooking()]);
      expect(result.current.error).toBe("");
    });

    it("ignores a slow refresh that was overtaken by a newer one", async () => {
      const { result } = await renderLoaded();

      let resolveSlow!: (bookings: BookingWithEvent[]) => void;
      vi.mocked(listMyBookings).mockReturnValueOnce(
        new Promise((resolve) => (resolveSlow = resolve)),
      );
      act(() => result.current.refresh());
      vi.mocked(listMyBookings).mockResolvedValueOnce([
        makeBooking({ tickets: 1 }),
      ]);
      act(() => result.current.refresh());
      await waitFor(() => expect(result.current.bookings[0].tickets).toBe(1));

      await act(async () => resolveSlow([makeBooking({ tickets: 9 })]));

      expect(result.current.bookings[0].tickets).toBe(1);
    });
  });
});
