import type { EventSummary } from "../services/event.service";

export type BookingBlock = "CANCELLED" | "STARTED" | "SOLD_OUT";

/** Plain-language reasons for each block, shown next to disabled controls. */
export const BOOKING_BLOCK_MESSAGES: Record<BookingBlock, string> = {
  CANCELLED: "This event was cancelled",
  STARTED: "This event has already started",
  SOLD_OUT: "No seats left to book",
};

/** True once the event's start time has been reached. */
export function hasStarted(startsAt: string, now = Date.now()): boolean {
  return new Date(startsAt).getTime() <= now;
}

/**
 * Why tickets cannot be booked for this event, or null if they can.
 * The backend enforces the same rules; this only explains them up front.
 */
export function getBookingBlock(
  event: Pick<EventSummary, "status" | "startsAt" | "seatsAvailable">,
  now = Date.now(),
): BookingBlock | null {
  if (event.status === "CANCELLED") {
    return "CANCELLED";
  }

  if (hasStarted(event.startsAt, now)) {
    return "STARTED";
  }

  if (event.seatsAvailable < 1) {
    return "SOLD_OUT";
  }

  return null;
}
