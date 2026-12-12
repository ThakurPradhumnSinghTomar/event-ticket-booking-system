import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { AuthProvider } from "./auth-context";
import { useAuth } from "./use-auth";
import api from "../lib/api";

// Real services and interceptors; only the network is replaced.

interface Reply {
  status: number;
  data?: unknown;
}
type Route = (config: InternalAxiosRequestConfig) => Reply | Promise<Reply>;

const originalAdapter = api.defaults.adapter;
let routes: Record<string, Route>;
let requests: InternalAxiosRequestConfig[];

const me = { user: { id: "user-123", role: "USER" } };
const loginOk = { token: "new-token", user: { ...me.user, email: "u@x.com" } };
const credentials = { email: "u@x.com", password: "password123" };

function deferred() {
  let resolve!: (reply: Reply) => void;
  const promise = new Promise<Reply>((done) => (resolve = done));
  return { promise, resolve };
}

async function restoredSession() {
  localStorage.setItem("token", "stored-token");
  const view = renderHook(() => useAuth(), { wrapper: AuthProvider });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return view.result;
}

describe("Authentication session", () => {
  beforeEach(() => {
    localStorage.clear();
    requests = [];
    routes = {
      "/auth/me": () => ({ status: 200, data: me }),
      "/auth/login": () => ({ status: 200, data: loginOk }),
      "/events": () => ({ status: 200, data: {} }),
    };
    api.defaults.adapter = async (config) => {
      requests.push(config);
      const { status, data = {} } = await routes[config.url!](config);
      const response = {
        status,
        data,
        config,
        headers: {},
        statusText: "",
      };
      if (status === 0) {
        throw new AxiosError("Network Error", "ERR_NETWORK", config);
      }
      if (status >= 400) {
        throw new AxiosError("Failed", "ERR", config, {}, response);
      }
      return response;
    };
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it("removes a token the backend rejects", async () => {
    routes["/auth/me"] = () => ({ status: 401 });

    const session = await restoredSession();

    expect(session.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("token")).toBeNull();
  });

  it.each([
    ["the network is down", 0],
    ["the server fails", 500],
  ])("keeps the token when %s during restore", async (_label, status) => {
    routes["/auth/me"] = () => ({ status });

    const session = await restoredSession();

    expect(session.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("token")).toBe("stored-token");
  });

  it("sends the new token on requests made after login", async () => {
    const view = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await act(() => view.result.current.login(credentials));

    await api.get("/events");

    expect(requests.at(-1)!.headers.Authorization).toBe("Bearer new-token");
  });

  it("logs out when a protected request returns 401", async () => {
    const session = await restoredSession();
    routes["/events"] = () => ({ status: 401 });

    await act(() => expect(api.get("/events")).rejects.toThrow());

    expect(session.current.user).toBeNull();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("stays logged in when a request is forbidden", async () => {
    const session = await restoredSession();
    routes["/events"] = () => ({ status: 403 });

    await act(() => expect(api.get("/events")).rejects.toThrow());

    expect(session.current.isAuthenticated).toBe(true);
  });

  it("keeps the current session when a login attempt fails", async () => {
    const session = await restoredSession();
    routes["/auth/login"] = () => ({ status: 401 });

    await act(() =>
      expect(session.current.login(credentials)).rejects.toThrow(),
    );

    expect(session.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem("token")).toBe("stored-token");
  });

  it("ignores a late 401 that belongs to an older token", async () => {
    const session = await restoredSession();
    const slow = deferred();
    routes["/events"] = () => slow.promise;
    const oldRequest = api.get("/events");
    await waitFor(() => expect(requests.at(-1)!.url).toBe("/events"));
    await act(() => session.current.login(credentials));

    slow.resolve({ status: 401 });
    await act(() => expect(oldRequest).rejects.toThrow());

    expect(session.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem("token")).toBe("new-token");
  });

  it("does not restore a session that was logged out meanwhile", async () => {
    const slow = deferred();
    routes["/auth/me"] = () => slow.promise;
    localStorage.setItem("token", "stored-token");
    const view = renderHook(() => useAuth(), { wrapper: AuthProvider });

    act(() => view.result.current.logout());
    await act(async () => slow.resolve({ status: 200, data: me }));

    expect(view.result.current.user).toBeNull();
    expect(view.result.current.isLoading).toBe(false);
  });

  it("is not disturbed by a stale restore after a new login", async () => {
    const slow = deferred();
    routes["/auth/me"] = () => slow.promise;
    localStorage.setItem("token", "stored-token");
    const view = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await act(() => view.result.current.login(credentials));
    expect(view.result.current.isLoading).toBe(false);
    await act(async () => slow.resolve({ status: 401 }));

    expect(view.result.current.user).toEqual(loginOk.user);
    expect(localStorage.getItem("token")).toBe("new-token");
  });
});
