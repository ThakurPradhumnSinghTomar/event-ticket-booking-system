
import bcrypt from "bcrypt";
import prisma from "./lib/prisma";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";
import { seedAdmin } from "./scripts/seed-admin";

describe("Admin seed", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should create an admin user with a hashed password", async () => {
    const email = "admin@example.com";
    const password = "admin-password-123";

    await seedAdmin(email, password);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    expect(user).not.toBeNull();
    expect(user?.role).toBe("ADMIN");
    expect(user?.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, user!.passwordHash)).toBe(true);
  });

  it("should not create duplicate admin users when run multiple times", async () => {
    const email = "admin@example.com";
    const password = "admin-password-123";

    await seedAdmin(email, password);
    await seedAdmin(email, password);

    const users = await prisma.user.findMany({
      where: { email },
    });

    expect(users).toHaveLength(1);
    expect(users[0].role).toBe("ADMIN");
  });

  it("should promote an existing user to admin and update the password", async () => {
    const email = "existing@example.com";
    const oldPasswordHash = await bcrypt.hash("old-password-123", 10);
    const newPassword = "new-admin-password-123";

    await prisma.user.create({
      data: {
        email,
        passwordHash: oldPasswordHash,
        role: "USER",
      },
    });

    await seedAdmin(email, newPassword);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    expect(user?.role).toBe("ADMIN");
    expect(user?.passwordHash).not.toBe(oldPasswordHash);
    expect(await bcrypt.compare(newPassword, user!.passwordHash)).toBe(true);
  });
});
