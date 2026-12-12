import { beforeEach, describe, expect, it } from "vitest";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";

import api from "./api";

let sent: InternalAxiosRequestConfig | undefined;

/** Replaces the network for one request and records what would be sent. */
const adapter: AxiosAdapter = async (config) => {
  sent = config;
  return { data: {}, status: 200, statusText: "OK", headers: {}, config };
};

function authorizationHeaders() {
  return Object.keys(sent!.headers.toJSON()).filter(
    (name) => name.toLowerCase() === "authorization",
  );
}

describe("API authorization interceptor", () => {
  beforeEach(() => {
    sent = undefined;
    localStorage.clear();
  });

  it.each(["get", "post", "put", "delete"] as const)(
    "adds the bearer token to %s requests",
    async (method) => {
      localStorage.setItem("token", "jwt-token");

      await api.request({ method, url: "/events", adapter });

      expect(sent!.headers.Authorization).toBe("Bearer jwt-token");
    },
  );

  it("adds no Authorization header without a token", async () => {
    await api.get("/events", { adapter });

    expect(authorizationHeaders()).toEqual([]);
  });

  it("stops sending the header once the token is removed", async () => {
    localStorage.setItem("token", "jwt-token");
    await api.get("/events", { adapter });
    localStorage.removeItem("token");

    await api.get("/events", { adapter });

    expect(authorizationHeaders()).toEqual([]);
  });

  it("preserves unrelated headers", async () => {
    localStorage.setItem("token", "jwt-token");

    await api.post("/events", {}, { adapter, headers: { "X-Trace": "abc" } });

    expect(sent!.headers["X-Trace"]).toBe("abc");
    expect(sent!.headers["Content-Type"]).toBe("application/json");
  });

  it("never sends a duplicate Authorization header", async () => {
    localStorage.setItem("token", "jwt-token");

    await api.get("/events", {
      adapter,
      headers: { authorization: "Bearer old-token" },
    });

    expect(authorizationHeaders()).toHaveLength(1);
    expect(sent!.headers.get("Authorization")).toBe("Bearer jwt-token");
  });
});
