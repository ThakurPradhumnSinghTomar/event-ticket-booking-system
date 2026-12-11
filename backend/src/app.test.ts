import request from "supertest";
import app from "./app";

describe("GET /api/health", () => {
  it("should return 200 and status ok", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
    });
  });
});

describe("Unknown routes", () => {
  it("should return 404 with the standard error shape", async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
        details: [],
      },
    });
  });
});

describe("Validation errors", () => {
  it("should return 400 with the standard error shape for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send('{"invalid-json":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "body",
            message: "Invalid JSON",
          },
        ],
      },
    });
  });
});
