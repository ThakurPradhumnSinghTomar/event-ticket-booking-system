
import bcrypt from "bcrypt";
import { AppError } from "../errors/app-error";
import { createUser } from "../repositories/user.repository";
import type { RegisterInput } from "../schemas/auth.schema";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { findUserByEmail } from "../repositories/user.repository";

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

export async function loginUser(input: RegisterInput) {
  const user = await findUserByEmail(input.email);

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    },
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  };
}
