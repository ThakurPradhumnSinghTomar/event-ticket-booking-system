
import { describe, expect, it, vi, beforeEach } from "vitest";
import api from "../lib/api";
import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "./auth.service";

vi.mock("../lib/api", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

describe("Authentication service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers a user with email and password", async () => {
    const response = {
      data: {
        user: {
          id: "user-123",
          email: "test@example.com",
          role: "USER",
        },
      },
    };

    vi.mocked(api.post).mockResolvedValue(response);

    const result = await registerUser({
      email: "test@example.com",
      password: "password123",
    });

    expect(api.post).toHaveBeenCalledWith("/auth/register", {
      email: "test@example.com",
      password: "password123",
    });
    expect(result).toEqual(response.data.user);
  });

  it("logs in a user and returns the token and user", async () => {
    const response = {
      data: {
        token: "jwt-token",
        user: {
          id: "user-123",
          email: "test@example.com",
          role: "USER",
        },
      },
    };

    vi.mocked(api.post).mockResolvedValue(response);

    const result = await loginUser({
      email: "test@example.com",
      password: "password123",
    });

    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "test@example.com",
      password: "password123",
    });
    expect(result).toEqual(response.data);
  });

  it("fetches the current user using the supplied token", async () => {
    const response = {
      data: {
        user: {
          id: "user-123",
          role: "USER",
        },
      },
    };

    vi.mocked(api.get).mockResolvedValue(response);

    const result = await getCurrentUser("jwt-token");

    expect(api.get).toHaveBeenCalledWith("/auth/me", {
      headers: {
        Authorization: "Bearer jwt-token",
      },
    });
    expect(result).toEqual(response.data.user);
  });
});
