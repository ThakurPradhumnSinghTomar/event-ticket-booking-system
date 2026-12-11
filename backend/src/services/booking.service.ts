
import { AppError } from "../errors/app-error";
import { createBooking } from "../repositories/booking.repository";

export async function bookEvent(
  userId: string,
  eventId: string,
  tickets: number,
) {
  const result = await createBooking(userId, eventId, tickets);

  if ("error" in result) {
    switch (result.error) {
      case "EVENT_NOT_FOUND":
        throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");

      case "EVENT_NOT_BOOKABLE":
        throw new AppError(
          400,
          "EVENT_NOT_BOOKABLE",
          "This event is not available for booking",
        );

      case "INSUFFICIENT_SEATS":
        throw new AppError(
          400,
          "INSUFFICIENT_SEATS",
          "Not enough seats are available",
        );

      case "BOOKING_UNAVAILABLE":
        throw new AppError(
          400,
          "BOOKING_UNAVAILABLE",
          "Booking is no longer available",
        );
    }
  }

  return result.booking;
}
