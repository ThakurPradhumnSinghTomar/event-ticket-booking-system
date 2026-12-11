
import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../lib/prisma";

export async function seedAdmin(
  email: string,
  password: string,
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: {
      email: normalizedEmail,
    },
    update: {
      passwordHash,
      role: "ADMIN",
    },
    create: {
      email: normalizedEmail,
      passwordHash,
      role: "ADMIN",
    },
  });
}
