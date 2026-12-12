import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";

describe("POST /api/events", () => {
  const adminToken = jwt.sign(
    {
      sub: "admin-123",
      role: "ADMIN",
    },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  const userToken = jwt.sign(
    {
      sub: "user-123",
      role: "USER",
    },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  const validEvent = {
    code: "EVT-001",
    name: "Rock Concert",
    venue: "Indore Stadium",
    category: "CONCERT",
    startsAt: "2027-06-15T18:00:00.000Z",
    price: 499.99,
    seatsAvailable: 500,
  };

  async function createTestEvent() {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    return response.body.event;
  }

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should reject an unauthenticated request", async () => {
    const response = await request(app).post("/api/events").send(validEvent);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should reject a regular user", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEvent);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("should allow an admin to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(response.status).toBe(201);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        code: validEvent.code,
        name: validEvent.name,
        venue: validEvent.venue,
        category: validEvent.category,
        seatsAvailable: validEvent.seatsAvailable,
      })
    );
  });

  it("should reject an event with a duplicate code", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    expect(response.status).toBe(409);
  });

  it("should reject an event with missing required fields", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "EVT-002",
        name: "Rock Concert",
      });

    expect(response.status).toBe(400);
  });

  it("should reject an invalid event category", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        code: "EVT-003",
        category: "FESTIVAL",
      });

    expect(response.status).toBe(400);
  });

  it("should reject a negative ticket price", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        code: "EVT-004",
        price: -100,
      });

    expect(response.status).toBe(400);
  });

  it("should reject negative available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent,
        code: "EVT-005",
        seatsAvailable: -10,
      });

    expect(response.status).toBe(400);
  });

  describe("POST /api/events/:id/add-seats", () => {
    it("should reject an unauthenticated request", async () => {
      const event = await createTestEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 10 });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("should reject a regular user", async () => {
      const event = await createTestEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ seats: 10 });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe("FORBIDDEN");
    });

    it("should allow an admin to add seats", async () => {
      const event = await createTestEvent();

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 10 });

      expect(response.status).toBe(200);
      expect(response.body.event.seatsAvailable).toBe(510);
    });

    it.each([0, -1, 1.5, "10", null])(
      "should reject an invalid seat count: %s",
      async (seats) => {
        const event = await createTestEvent();

        const response = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set("Authorization", `Bearer ${adminToken}`)
          .send({ seats });

        expect(response.status).toBe(400);
      }
    );

    it("should return 404 if the event does not exist", async () => {
      const response = await request(app)
        .post("/api/events/00000000-0000-4000-8000-000000000000/add-seats")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ seats: 10 });

      expect(response.status).toBe(404);
    });
  });
});
