
import request from "supertest";
import bcrypt from "bcrypt";
import app from "./app";
import { createUser } from "./repositories/user.repository";
import { resetDatabase, disconnectDatabase } from "./test-utils/db";

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("should return a token and user for valid credentials", async () => {
    const password = "StrongPassword123";
    const passwordHash = await bcrypt.hash(password, 12);

    await createUser({
      email: "login@example.com",
      passwordHash,
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password,
      });

    expect(response.status).toBe(200);

    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.token.length).toBeGreaterThan(0);

    expect(response.body.user).toEqual(
      expect.objectContaining({
        email: "login@example.com",
        role: "USER",
      }),
    );

    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });


  it("should reject an incorrect password", async () => {
    const passwordHash = await bcrypt.hash("StrongPassword123", 12);

    await createUser({
      email: "login@example.com",
      passwordHash,
    });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password: "WrongPassword123",
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
        details: [],
      },
    });
  });

  it("should reject an unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "StrongPassword123",
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
        details: [],
      },
    });
  });



  it("should reject a missing email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        password: "StrongPassword123",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should reject a missing password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should reject an invalid email format", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "not-an-email",
        password: "StrongPassword123",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });


});
