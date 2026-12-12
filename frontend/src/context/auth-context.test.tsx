import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { AuthProvider } from "./auth-context";
import { useAuth } from "./use-auth";
import {
  getCurrentUser,
  loginUser,
  registerUser,
} from "../services/auth.service";

vi.mock("../services/auth.service", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

const user = {
  id: "user-123",
  email: "user@example.com",
  role: "USER" as const,
  createdAt: "2026-12-01T00:00:00.000Z",
};
const credentials = { email: "user@example.com", password: "password123" };

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it("is unauthenticated and not loading when there is no token", () => {
    const { result } = renderAuth();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it("is loading until the stored session has been restored", async () => {
    localStorage.setItem("token", "stored-token");
    vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-123", role: "USER" });

    const { result } = renderAuth();

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual({ id: "user-123", role: "USER" });
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("removes the token when the session cannot be restored", async () => {
    localStorage.setItem("token", "expired-token");
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("Unauthorized"));

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("saves only the token and sets the user on login", async () => {
    vi.mocked(loginUser).mockResolvedValue({ token: "jwt-token", user });
    const { result } = renderAuth();

    await act(() => result.current.login(credentials));

    expect(result.current.user).toEqual(user);
    expect({ ...localStorage }).toEqual({ token: "jwt-token" });
  });

  it("stores nothing and rethrows when login fails", async () => {
    vi.mocked(loginUser).mockRejectedValue(new Error("Nope"));
    const { result } = renderAuth();

    await expect(
      act(() => result.current.login(credentials)),
    ).rejects.toThrow("Nope");
    expect(localStorage.getItem("token")).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("does not log the user in after registration", async () => {
    vi.mocked(registerUser).mockResolvedValue(user);
    const { result } = renderAuth();

    await act(() => result.current.register(credentials));

    expect(registerUser).toHaveBeenCalledWith(credentials);
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("removes the token and user on logout", async () => {
    vi.mocked(loginUser).mockResolvedValue({ token: "jwt-token", user });
    const { result } = renderAuth();
    await act(() => result.current.login(credentials));

    act(() => result.current.logout());

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("throws when useAuth is used outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth must be used within an AuthProvider",
    );
  });
});
