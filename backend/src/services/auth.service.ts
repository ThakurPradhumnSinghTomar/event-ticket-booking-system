
import bcrypt from "bcrypt";
import { AppError } from "../errors/app-error";
import { createUser } from "../repositories/user.repository";
import type { RegisterInput } from "../schemas/auth.schema";

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const user = await createUser({
      email: input.email,
      passwordHash,
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(409, "CONFLICT", "Email is already registered", [
        {
          field: "email",
          message: "Email is already registered",
        },
      ]);
    }

    throw error;
  }
}
