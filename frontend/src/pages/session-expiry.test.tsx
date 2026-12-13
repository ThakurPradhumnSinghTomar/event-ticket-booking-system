import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import ExplorePage from "./explore-page";
import MyBookingsPage from "./my-bookings-page";
import { AuthProvider } from "../context/auth-context";
import api from "../lib/api";
import ProtectedRoute from "../routes/protected-route";
import { makeBooking } from "../test/booking-factory";
import { makeEvent } from "../test/event-factory";

// Real services, interceptors and auth provider; only the network is replaced.

const originalAdapter = api.defaults.adapter;
let routes: Record<string, (config: InternalAxiosRequestConfig) => unknown>;

const UNAUTHORIZED = {
  status: 401,
  data: { error: { code: "UNAUTHORIZED", message: "Invalid or expired token" } },
};

describe("Session expiry while booking or cancelling", () => {
  beforeEach(() => {
    localStorage.setItem("token", "stored-token");
    routes = {
      "get /auth/me": () => ({
        status: 200,
        data: { user: { id: "u1", email: "u@x.com", role: "USER" } },
      }),
    };
    api.defaults.adapter = async (config) => {
      const key = `${config.method} ${config.url}`;
      const { status, data } = routes[key](config) as {
        status: number;
        data: unknown;
      };
      const response = { status, data, config, headers: {}, statusText: "" };

      if (status >= 400) {
        throw new AxiosError("Failed", "ERR", config, {}, response);
      }
      return response;
    };
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    localStorage.clear();
  });

  it("leaves the user signed out with no dialog when booking gets a 401", async () => {
    routes["get /events"] = () => ({
      status: 200,
      data: { events: [makeEvent()] },
    });
    routes["post /events/event-1/book"] = () => UNAUTHORIZED;
    render(
      <MemoryRouter>
        <AuthProvider>
          <ExplorePage />
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Book" }));

    await userEvent.click(
      screen.getByRole("button", { name: "Confirm booking" }),
    );

    expect(
      await screen.findByText("Sign in to see upcoming events."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("sends the user to sign in when cancelling gets a 401", async () => {
    routes["get /bookings/me"] = () => ({
      status: 200,
      data: { bookings: [makeBooking({ id: "b1" })] },
    });
    routes["post /bookings/b1/cancel"] = () => UNAUTHORIZED;
    render(
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <AuthProvider>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/my-bookings" element={<MyBookingsPage />} />
            </Route>
            <Route path="/login" element={<p>Login screen</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Cancel booking for Rock Music Festival",
      }),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Yes, cancel booking" }),
    );

    expect(await screen.findByText("Login screen")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });
});
