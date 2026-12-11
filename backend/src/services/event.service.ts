
import { Prisma } from "../generated/prisma/client";
import { AppError } from "../errors/app-error";
import { createEvent as createEventRecord } from "../repositories/event.repository";
import type { CreateEventInput } from "../schemas/event.schema";
import {
  findUpcomingEvents,
  searchEvents,
  updateEvent,
  cancelEvent,
} from "../repositories/event.repository";
import type { EventSearchInput } from "../schemas/event-search.schema";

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


export async function searchUpcomingEvents(filters: EventSearchInput) {
  const where: Prisma.EventWhereInput = {
    startsAt: {
      gt: new Date(),
    },
  };

  if (filters.name) {
    where.name = {
      contains: filters.name,
      mode: "insensitive",
    };
  }

  if (filters.venue) {
    where.venue = {
      contains: filters.venue,
      mode: "insensitive",
    };
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.startDate || filters.endDate) {
    where.startsAt = {
      gt: new Date(),
      ...(filters.startDate && {
        gte: new Date(filters.startDate),
      }),
      ...(filters.endDate && {
        lte: new Date(filters.endDate),
      }),
    };
  }

  if (
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined
  ) {
    where.price = {
      ...(filters.minPrice !== undefined && {
        gte: filters.minPrice,
      }),
      ...(filters.maxPrice !== undefined && {
        lte: filters.maxPrice,
      }),
    };
  }

  return searchEvents(where);
}

export async function updateEventDetails(
  id: string,
  eventData: Prisma.EventUpdateInput,
) {
  try {
    return await updateEvent(id, eventData);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === "P2002") {
        throw new AppError(
          409,
          "DUPLICATE_EVENT_CODE",
          "An event with this code already exists",
        );
      }

      if (error.code === "P2025") {
        throw new AppError(
          404,
          "EVENT_NOT_FOUND",
          "Event not found",
        );
      }
    }

    throw error;
  }
}


export async function deleteEvent(id: string) {
  try {
    return await cancelEvent(id);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new AppError(
        404,
        "EVENT_NOT_FOUND",
        "Event not found",
      );
    }

    throw error;
  }
}