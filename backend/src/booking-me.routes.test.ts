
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

describe("GET /api/bookings/me", () => {
  const userId = "user-123";
  const anotherUserId = "user-456";

  const userToken = jwt.sign(
    { sub: userId, role: "USER" },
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

  async function createTestEvent() {
    return createEvent({
      code: "EVT-MY-BOOKINGS",
      name: "Music Festival",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: new Date("2027-06-15T18:00:00.000Z"),
      price: 500,
      seatsAvailable: 100,
    });
  }

  async function createTestBooking(
    bookingUserId: string,
    eventId: string,
    tickets: number,
  ) {
    return prisma.booking.create({
      data: {
        userId: bookingUserId,
        eventId,
        tickets,
        totalPrice: 500 * tickets,
      },
    });
  }

  it("should reject unauthenticated requests", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should return bookings belonging to the logged-in user", async () => {
    const event = await createTestEvent();

    const booking = await createTestBooking(userId, event.id, 2);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({
      id: booking.id,
      userId,
      eventId: event.id,
      tickets: 2,
      status: "CONFIRMED",
    });
  });

  it("should not return bookings belonging to other users", async () => {
    const event = await createTestEvent();

    await createTestBooking(anotherUserId, event.id, 3);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(0);
  });

  it("should return an empty array when the user has no bookings", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });
});
