import request from "supertest";
import bcrypt from "bcrypt";
import app from "./app";
import prisma from "./lib/prisma";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";

describe("POST /api/auth/register", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should register a user, store a hashed password, and never return it", async () => {
    const userData = {
      email: "register@example.com",
      password: "StrongPassword123",
    };

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.status).toBe(201);

    expect(response.body.user).toEqual(
      expect.objectContaining({
        email: userData.email,
        role: "USER",
      })
    );

    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.user).not.toHaveProperty("passwordHash");

    const savedUser = await prisma.user.findUnique({
      where: {
        email: userData.email,
      },
    });

    expect(savedUser).not.toBeNull();
    expect(savedUser!.passwordHash).not.toBe(userData.password);

    const passwordMatches = await bcrypt.compare(
      userData.password,
      savedUser!.passwordHash
    );

    expect(passwordMatches).toBe(true);
  });

  it("should reject an invalid email address", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "invalid-email",
      password: "StrongPassword123",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "email",
            message: "Invalid email address",
          },
        ],
      },
    });
  });

  it("should reject registration when email is missing", async () => {
    const response = await request(app).post("/api/auth/register").send({
      password: "StrongPassword123",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "email",
            message: "Email is required",
          },
        ],
      },
    });
  });

  it("should reject registration when password is missing", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "missing-password@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "password",
            message: "Password is required",
          },
        ],
      },
    });
  });

  it("should reject passwords shorter than 8 characters", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "short-password@example.com",
      password: "Abc123",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "password",
            message: "Password must be at least 8 characters",
          },
        ],
      },
    });
  });

  it("should reject registration when email is already registered", async () => {
    const userData = {
      email: "duplicate-register@example.com",
      password: "StrongPassword123",
    };

    await request(app).post("/api/auth/register").send(userData);

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Email is already registered",
        details: [
          {
            field: "email",
            message: "Email is already registered",
          },
        ],
      },
    });
  });

  it("should always assign USER role even when ADMIN role is requested", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      email: "role-escalation@example.com",
      password: "StrongPassword123",
      role: "ADMIN",
    });

  expect(response.status).toBe(201);
  expect(response.body.user).toEqual(
    expect.objectContaining({
      email: "role-escalation@example.com",
      role: "USER",
    }),
  );

  const savedUser = await prisma.user.findUnique({
    where: {
      email: "role-escalation@example.com",
    },
  });

  expect(savedUser?.role).toBe("USER");
});

});
