import { AppError } from "../errors/app-error";
import { cancelBooking } from "../repositories/booking.repository";

export async function cancelUserBooking(
  bookingId: string,
  userId: string,
) {
  const result = await cancelBooking(bookingId, userId);

  if ("error" in result) {
    switch (result.error) {
      case "BOOKING_NOT_FOUND":
        throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found");

      case "FORBIDDEN":
        throw new AppError(
          403,
          "FORBIDDEN",
          "You can only cancel your own bookings",
        );

      case "BOOKING_ALREADY_CANCELLED":
        throw new AppError(
          400,
          "BOOKING_ALREADY_CANCELLED",
          "Booking has already been cancelled",
        );

      case "EVENT_ALREADY_STARTED":
        throw new AppError(
          400,
          "EVENT_ALREADY_STARTED",
          "Cannot cancel a booking after the event has started",
        );
    }
  }

  return result.booking;
}