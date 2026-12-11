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