import { beforeEach, describe, expect, it, vi } from "vitest";

import api from "../lib/api";
import { bookEvent, cancelBooking, listMyBookings } from "./booking.service";

vi.mock("../lib/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const booking = { id: "b1", eventId: "e1", tickets: 2, status: "CONFIRMED" };

describe("Booking service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("books tickets for an event and returns the booking", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { booking } });

    await expect(bookEvent("e1", 2)).resolves.toEqual(booking);
    expect(api.post).toHaveBeenCalledWith("/events/e1/book", { tickets: 2 });
  });

  it("lists the caller's bookings", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { bookings: [booking] } });

    await expect(listMyBookings()).resolves.toEqual([booking]);
    expect(api.get).toHaveBeenCalledWith("/bookings/me");
  });

  it("cancels a booking and returns it", async () => {
    const cancelled = { ...booking, status: "CANCELLED" };
    vi.mocked(api.post).mockResolvedValue({ data: { booking: cancelled } });

    await expect(cancelBooking("b1")).resolves.toEqual(cancelled);
    expect(api.post).toHaveBeenCalledWith("/bookings/b1/cancel");
  });
});
