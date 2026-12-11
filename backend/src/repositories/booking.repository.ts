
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



export async function cancelBooking(
  bookingId: string,
  userId: string,
) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      return { error: "BOOKING_NOT_FOUND" as const };
    }

    if (booking.userId !== userId) {
      return { error: "FORBIDDEN" as const };
    }

    if (booking.status !== "CONFIRMED") {
      return { error: "BOOKING_ALREADY_CANCELLED" as const };
    }

    const now = new Date();

    if (booking.event.startsAt <= now) {
      return { error: "EVENT_ALREADY_STARTED" as const };
    }

    // Atomically claim the cancellation.
    const cancellation = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED",
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (cancellation.count !== 1) {
      return { error: "BOOKING_ALREADY_CANCELLED" as const };
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        seatsAvailable: {
          increment: booking.tickets,
        },
      },
    });

    return {
      booking: {
        ...booking,
        status: "CANCELLED" as const,
      },
    };
  });
}
