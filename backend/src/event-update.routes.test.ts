
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import {
  resetDatabase,
  disconnectDatabase,
} from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";

describe("PUT /api/events/:id", () => {
  const userToken = jwt.sign(
    { sub: "user-123", role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  const adminToken = jwt.sign(
    { sub: "admin-123", role: "ADMIN" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestEvent(code = "EVT-ORIGINAL") {
    return createEvent({
      code,
      name: "Original Event",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: new Date("2027-06-15T18:00:00.000Z"),
      price: 499,
      seatsAvailable: 100,
    });
  }

  const updatedEvent = {
    code: "EVT-UPDATED",
    name: "Updated Music Festival",
    venue: "Bhopal Stadium",
    category: "SPORTS",
    startsAt: "2027-07-20T18:00:00.000Z",
    price: 799,
    seatsAvailable: 200,
  };

  it("should reject unauthenticated requests", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .send(updatedEvent);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should reject updates from regular users", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow admins to update an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      code: "EVT-UPDATED",
      name: "Updated Music Festival",
      venue: "Bhopal Stadium",
      category: "SPORTS",
      seatsAvailable: 200,
    });
  });

  it("should reject an update using another event's code", async () => {
    const event = await createTestEvent("EVT-ORIGINAL");

    await createTestEvent("EVT-OTHER");

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        code: "EVT-OTHER",
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });

  it("should allow an event to retain its own event code", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        code: "EVT-ORIGINAL",
      });

    expect(response.status).toBe(200);
    expect(response.body.event.code).toBe("EVT-ORIGINAL");
  });

  it("should reject invalid event data", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        price: -100,
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should return 404 when the event does not exist", async () => {
    const response = await request(app)
      .put("/api/events/non-existent-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(404);
  });
});
