import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";
import prisma from "./lib/prisma";

describe("DELETE /api/events/:id", () => {
  const userToken = jwt.sign(
    { sub: "user-123", role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  const adminToken = jwt.sign(
    { sub: "admin-123", role: "ADMIN" },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestEvent(code = "EVT-DELETE") {
    return createEvent({
      code,
      name: "Event to Delete",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: new Date("2027-06-15T18:00:00.000Z"),
      price: 499,
      seatsAvailable: 100,
    });
  }

  it("should reject unauthenticated deletion requests", async () => {
    const event = await createTestEvent();

    const response = await request(app).delete(`/api/events/${event.id}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should reject deletion requests from regular users", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow admins to delete an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });

  it("should mark the event as cancelled instead of permanently deleting it", async () => {
    const event = await createTestEvent();

    await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    const deletedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(deletedEvent).not.toBeNull();
    expect(deletedEvent?.status).toBe("CANCELLED");
    expect(deletedEvent?.cancelledAt).toBeInstanceOf(Date);
  });

  it("should return 404 when the event does not exist", async () => {
    const response = await request(app)
      .delete("/api/events/non-existent-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("should not include a cancelled event in upcoming events", async () => {
    const event = await createTestEvent();

    await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    const eventIds = response.body.events.map(
      (item: { id: string }) => item.id
    );

    expect(eventIds).not.toContain(event.id);
  });
});
