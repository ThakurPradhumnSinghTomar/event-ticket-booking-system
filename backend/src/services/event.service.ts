
import { Prisma } from "../generated/prisma/client";
import { AppError } from "../errors/app-error";
import { createEvent as createEventRecord } from "../repositories/event.repository";
import type { CreateEventInput } from "../schemas/event.schema";
import { findUpcomingEvents } from "../repositories/event.repository";

export async function createEvent(eventData: CreateEventInput) {
  try {
    return await createEventRecord(eventData);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "DUPLICATE_EVENT_CODE",
        "An event with this code already exists",
      );
    }

    throw error;
  }
}

export async function getUpcomingEvents() {
  return findUpcomingEvents();
}