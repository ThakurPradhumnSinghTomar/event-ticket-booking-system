
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "./app";
import { env } from "./config/env";
import {
  resetDatabase,
  disconnectDatabase,
} from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";

describe("GET /api/events/search", () => {
  const userToken = jwt.sign(
    { sub: "user-123", role: "USER" },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function seedEvents() {
    await createEvent({
      code: "EVT-ROCK",
      name: "Rock Music Festival",
      venue: "Indore Stadium",
      category: "CONCERT",
      startsAt: new Date("2027-06-15T18:00:00.000Z"),
      price: 499,
      seatsAvailable: 100,
    });

    await createEvent({
      code: "EVT-TECH",
      name: "Technology Conference",
      venue: "Bhopal Convention Centre",
      category: "CONFERENCE",
      startsAt: new Date("2027-07-20T09:00:00.000Z"),
      price: 999,
      seatsAvailable: 200,
    });

    await createEvent({
      code: "EVT-SPORT",
      name: "Football Championship",
      venue: "Indore Stadium",
      category: "SPORTS",
      startsAt: new Date("2027-08-10T15:00:00.000Z"),
      price: 299,
      seatsAvailable: 300,
    });
  }

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/events/search");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("should return all upcoming events when no filters are provided", async () => {
    await seedEvents();

    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(3);
  });

  it("should filter events by name", async () => {
    await seedEvents();

    const response = await request(app)
      .get("/api/events/search?name=rock")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].code).toBe("EVT-ROCK");
  });

  it("should filter events by venue", async () => {
    await seedEvents();

    const response = await request(app)
      .get("/api/events/search?venue=Indore")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
  });

  it("should filter events by category", async () => {
    await seedEvents();

    const response = await request(app)
      .get("/api/events/search?category=SPORTS")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].code).toBe("EVT-SPORT");
  });

  it("should filter events by date range", async () => {
    await seedEvents();

    const response = await request(app)
      .get(
        "/api/events/search?startDate=2027-07-01T00:00:00.000Z&endDate=2027-07-31T23:59:59.999Z",
      )
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].code).toBe("EVT-TECH");
  });

  it("should filter events by price range", async () => {
    await seedEvents();

    const response = await request(app)
      .get("/api/events/search?minPrice=400&maxPrice=700")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].code).toBe("EVT-ROCK");
  });

  it("should combine multiple filters", async () => {
    await seedEvents();

    const response = await request(app)
      .get(
        "/api/events/search?venue=Indore&minPrice=200&maxPrice=600",
      )
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(
      response.body.events.map(
        (event: { code: string }) => event.code,
      ),
    ).toEqual(["EVT-ROCK", "EVT-SPORT"]);
  });
});
