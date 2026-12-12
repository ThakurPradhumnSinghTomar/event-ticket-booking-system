import api from "../lib/api";
import type { EventSummary } from "./event.service";

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** price at booking time x tickets; a database decimal serialized as a string. */
  totalPrice: string;
  status: BookingStatus;
  /** ISO 8601, UTC. */
  bookedAt: string;
}

/** A booking as returned by `GET /bookings/me`, with its event attached. */
export interface BookingWithEvent extends Booking {
  event: EventSummary;
}

/** Books `tickets` seats; the API rejects it if they are not available. */
export async function bookEvent(
  eventId: string,
  tickets: number,
): Promise<Booking> {
  const response = await api.post<{ booking: Booking }>(
    `/events/${eventId}/book`,
    { tickets },
  );

  return response.data.booking;
}

/** The signed-in user's bookings, newest first. */
export async function listMyBookings(): Promise<BookingWithEvent[]> {
  const response = await api.get<{ bookings: BookingWithEvent[] }>(
    "/bookings/me",
  );

  return response.data.bookings;
}

/** Cancels one of the user's own bookings, returning its seats to the event. */
export async function cancelBooking(bookingId: string): Promise<Booking> {
  const response = await api.post<{ booking: Booking }>(
    `/bookings/${bookingId}/cancel`,
  );

  return response.data.booking;
}
