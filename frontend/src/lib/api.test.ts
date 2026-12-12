
import { describe, expect, it } from "vitest";
import api from "./api";

describe("API client", () => {
  it("uses the configured backend base URL", () => {
    expect(api.defaults.baseURL).toBe(
      import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    );
  });

  it("sets JSON as the default content type", () => {
    expect(api.defaults.headers["Content-Type"]).toBe("application/json");
  });
});
