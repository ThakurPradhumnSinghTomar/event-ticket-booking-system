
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

describe("POST /api/events/:id/book", () => {
  const userId = "user-123";

  const userToken = jwt.sign(
    { sub: userId, role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  beforeEach(async () => {
    await resetDatabase();

    // A real user is required because Booking has a User foreign key.
    await prisma.user.create({
      data: {
        id: userId,
        email: "booking-user@example.com",
        passwordHash: "test-password-hash",
      },
    });
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestEvent(
    overrides: Partial<{
      startsAt: Date;
      seatsAvailable: number;
      status: "ACTIVE" | "CANCELLED";
    }> = {},
  ) {
    return createEvent({
      code: "EVT-BOOKING",
      name: "Music Festival",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: overrides.startsAt ?? new Date("2027-06-15T18:00:00.000Z"),
      price: 500,
      seatsAvailable: overrides.seatsAvailable ?? 100,
      status: overrides.status ?? "ACTIVE",
    });
  }

  it("should reject unauthenticated booking requests", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should allow a user to book tickets successfully", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 2,
      status: "CONFIRMED",
    });
  });

  it("should store the correct total price snapshot", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(Number(response.body.booking.totalPrice)).toBe(1500);
  });

  it("should decrease available seats after successful booking", async () => {
    const event = await createTestEvent();

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(97);
  });

  it.each([0, -1, 1.5, "2", null])(
    "should reject invalid ticket quantity: %s",
    async (tickets) => {
      const event = await createTestEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets });

      expect(response.status).toBe(400);

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.seatsAvailable).toBe(100);
    },
  );

  it("should reject bookings exceeding available seats", async () => {
    const event = await createTestEvent({ seatsAvailable: 2 });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(400);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.seatsAvailable).toBe(2);
  });

  it("should reject bookings for past events", async () => {
    const event = await createTestEvent({
      startsAt: new Date("2020-01-01T18:00:00.000Z"),
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
  });

  it("should reject bookings for cancelled events", async () => {
    const event = await createTestEvent({ status: "CANCELLED" });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
  });

  it("should return 404 when the event does not exist", async () => {
    const response = await request(app)
      .post("/api/events/non-existent-id/book")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
  });
});
