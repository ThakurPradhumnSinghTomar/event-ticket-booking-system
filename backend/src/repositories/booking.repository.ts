
import prisma from "../lib/prisma";

export async function createBooking(
  userId: string,
  eventId: string,
  tickets: number,
) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();

    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      return { error: "EVENT_NOT_FOUND" as const };
    }

    if (event.status !== "ACTIVE" || event.startsAt <= now) {
      return { error: "EVENT_NOT_BOOKABLE" as const };
    }

    if (event.seatsAvailable < tickets) {
      return { error: "INSUFFICIENT_SEATS" as const };
    }

    const seatUpdate = await tx.event.updateMany({
      where: {
        id: eventId,
        status: "ACTIVE",
        startsAt: { gt: now },
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: {
          decrement: tickets,
        },
      },
    });

    if (seatUpdate.count !== 1) {
      return { error: "BOOKING_UNAVAILABLE" as const };
    }

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.price.mul(tickets),
      },
    });

    return { booking };
  });
}



export async function findBookingsByUserId(userId: string) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      event: true,
    },
    orderBy: {
      bookedAt: "desc",
    },
  });
}
