
import type { Prisma } from "../generated/prisma/client";
import prisma from "../lib/prisma";

export async function createEvent(eventData: Prisma.EventCreateInput) {
  return prisma.event.create({
    data: eventData,
  });
}
