import { AppError } from "../errors/app-error";
import { addEventSeats } from "../repositories/event.repository";

export async function addSeatsToEvent(eventId: string, seats: number) {
  try {
    return await addEventSeats(eventId, seats);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");
    }

    throw error;
  }
}