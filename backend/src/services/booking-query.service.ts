
import { findBookingsByUserId } from "../repositories/booking.repository";

export async function getMyBookings(userId: string) {
  return findBookingsByUserId(userId);
}
