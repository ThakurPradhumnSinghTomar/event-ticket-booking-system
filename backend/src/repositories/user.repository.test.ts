
// backend/src/repositories/user.repository.test.ts

import prisma from "../lib/prisma";
import { resetDatabase, disconnectDatabase } from "../test-utils/db";
import { createUser } from "./user.repository";

describe("User repository", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should reject creating a user with an email that already exists", async () => {
    const userData = {
      email: "duplicate@example.com",
      passwordHash: "hashed-password",
    };

    await createUser(userData);

    await expect(createUser(userData)).rejects.toMatchObject({
      code: "P2002",
    });
  });
});
