import type { BookingWithEvent } from "../services/booking.service";
import { makeEvent } from "./event-factory";

export function makeBooking(
  overrides: Partial<BookingWithEvent> = {},
): BookingWithEvent {
  const event = overrides.event ?? makeEvent();

  return {
    id: "booking-1",
    userId: "user-1",
    eventId: event.id,
    tickets: 2,
    totalPrice: "998",
    status: "CONFIRMED",
    bookedAt: "2026-12-12T10:00:00.000Z",
    ...overrides,
    event,
  };
}
