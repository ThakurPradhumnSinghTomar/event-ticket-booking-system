
import { Prisma } from "./generated/prisma/client";
import prisma from "./lib/prisma";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";
import { createEvent } from "./repositories/event.repository";

describe("Event repository", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should reject an event with a duplicate code", async () => {
    const eventData = {
      code: "EVT-001",
      name: "Rock Concert",
      venue: "Indore Stadium",
      category: "CONCERT" as const,
      startsAt: new Date("2027-06-15T18:00:00.000Z"),
      price: 499.99,
      seatsAvailable: 500,
    };

    await createEvent(eventData);

    await expect(createEvent(eventData)).rejects.toMatchObject({
      code: "P2002",
    });
  });
});
