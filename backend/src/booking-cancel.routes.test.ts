
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import {
  resetDatabase,
  disconnectDatabase,
} from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";
import prisma from "./lib/prisma";

describe("POST /api/bookings/:id/cancel", () => {
  const userId = "user-123";
  const anotherUserId = "user-456";

  const userToken = jwt.sign(
    { sub: userId, role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  const anotherUserToken = jwt.sign(
    { sub: anotherUserId, role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  beforeEach(async () => {
    await resetDatabase();

    await prisma.user.createMany({
      data: [
        {
          id: userId,
          email: "booking-user@example.com",
          passwordHash: "test-password-hash",
        },
        {
          id: anotherUserId,
          email: "another-user@example.com",
          passwordHash: "test-password-hash",
        },
      ],
    });
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestEvent(
    startsAt = new Date("2027-06-15T18:00:00.000Z"),
  ) {
    return createEvent({
      code: "EVT-CANCEL",
      name: "Music Festival",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt,
      price: 500,
      seatsAvailable: 97,
    });
  }

  async function createTestBooking(
    bookingUserId: string,
    eventId: string,
  ) {
    return prisma.booking.create({
      data: {
        userId: bookingUserId,
        eventId,
        tickets: 3,
        totalPrice: 1500,
      },
    });
  }

  it("should reject unauthenticated cancellation requests", async () => {
    const event = await createTestEvent();
    const booking = await createTestBooking(userId, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should allow the booking owner to cancel a booking", async () => {
    const event = await createTestEvent();
    const booking = await createTestBooking(userId, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({
      id: booking.id,
      status: "CANCELLED",
    });
  });

  it("should reject cancellation by another user", async () => {
    const event = await createTestEvent();
    const booking = await createTestBooking(userId, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${anotherUserToken}`);

    expect(response.status).toBe(403);

    const unchangedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(unchangedBooking?.status).toBe("CONFIRMED");
  });

  it("should restore event seats after successful cancellation", async () => {
    const event = await createTestEvent();
    const booking = await createTestBooking(userId, event.id);

    await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(100);
  });

  it("should reject cancellation after the event has started", async () => {
    const event = await createTestEvent(
      new Date("2020-01-01T18:00:00.000Z"),
    );
    const booking = await createTestBooking(userId, event.id);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);

    const unchangedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(unchangedBooking?.status).toBe("CONFIRMED");

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.seatsAvailable).toBe(97);
  });

  it("should reject cancelling the same booking twice", async () => {
    const event = await createTestEvent();
    const booking = await createTestBooking(userId, event.id);

    await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(100);
  });

  it("should return 404 when the booking does not exist", async () => {
    const response = await request(app)
      .post("/api/bookings/non-existent-id/cancel")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });
});
