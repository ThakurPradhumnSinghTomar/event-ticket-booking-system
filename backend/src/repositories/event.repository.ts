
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
      startsAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });
}
