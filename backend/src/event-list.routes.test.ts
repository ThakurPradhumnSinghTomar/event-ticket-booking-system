
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";

describe("GET /api/events", () => {
  const userToken = jwt.sign(
    {
      sub: "user-123",
      role: "USER",
    },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  const adminToken = jwt.sign(
    {
      sub: "admin-123",
      role: "ADMIN",
    },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should reject an unauthenticated request", async () => {
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should allow an authenticated regular user to view events", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      events: [],
    });
  });

  it("should allow an admin to view events", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });

  it("should return only upcoming events sorted by start date", async () => {
    await createEvent({
      code: "EVT-PAST",
      name: "Past Event",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: new Date("2025-06-15T18:00:00.000Z"),
      price: 499.99,
      seatsAvailable: 100,
    });

    await createEvent({
      code: "EVT-LATE",
      name: "Later Event",
      venue: "Indore Stadium",
      category: "CONFERENCE",
      startsAt: new Date("2027-08-15T18:00:00.000Z"),
      price: 799.99,
      seatsAvailable: 200,
    });

    await createEvent({
      code: "EVT-EARLY",
      name: "Earlier Event",
      venue: "Indore Stadium",
      category: "SPORTS",
      startsAt: new Date("2027-05-15T18:00:00.000Z"),
      price: 299.99,
      seatsAvailable: 300,
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    expect(response.body.events).toHaveLength(2);

    expect(
      response.body.events.map((event: { code: string }) => event.code),
    ).toEqual(["EVT-EARLY", "EVT-LATE"]);
  });
});
