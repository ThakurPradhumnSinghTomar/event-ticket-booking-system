import type { Prisma } from "../generated/prisma/client";
import prisma from "../lib/prisma";

export async function createEvent(eventData: Prisma.EventCreateInput) {
  return prisma.event.create({
    data: eventData,
  });
}

export async function findUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      status: "ACTIVE",
      startsAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });
}

export async function searchEvents(where: Prisma.EventWhereInput) {
  return prisma.event.findMany({
    where: {
      ...where,
      status: "ACTIVE",
    },
    orderBy: {
      startsAt: "asc",
    },
  });
}

export async function updateEvent(
  id: string,
  eventData: Prisma.EventUpdateInput
) {
  return prisma.event.update({
    where: { id },
    data: eventData,
  });
}

export async function cancelEvent(id: string) {
  return prisma.event.update({
    where: { id },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
    },
  });
}

export async function addEventSeats(eventId: string, seats: number) {
  return prisma.event.update({
    where: { id: eventId },
    data: {
      seatsAvailable: {
        increment: seats,
      },
    },
  });
}