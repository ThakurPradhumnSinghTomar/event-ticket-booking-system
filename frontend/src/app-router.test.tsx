
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "./context/theme-context";
import AppRouter from "./app-router";
import { AuthProvider } from "./context/auth-context";

function renderAtRoute(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ThemeProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe("AppRouter", () => {
  it("renders the Explore page at /", () => {
    renderAtRoute("/");
    expect(
      screen.getByRole("heading", { name: /explore events/i }),
    ).toBeInTheDocument();
  });

  it("renders My Bookings at /my-bookings", () => {
    renderAtRoute("/my-bookings");
    expect(
      screen.getByRole("heading", { name: /my bookings/i }),
    ).toBeInTheDocument();
  });

  it("renders the Admin page at /admin", () => {
    renderAtRoute("/admin");
    expect(
      screen.getByRole("heading", { name: /event management/i }),
    ).toBeInTheDocument();
  });

  it("renders Login at /login", () => {
    renderAtRoute("/login");
    expect(
      screen.getByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("renders Register at /register", () => {
    renderAtRoute("/register");
    expect(
      screen.getByRole("heading", { name: /create your account/i }),
    ).toBeInTheDocument();
  });

  it("shows a not found page for an unknown route", () => {
    renderAtRoute("/unknown-route");
    expect(
      screen.getByRole("heading", { name: /page not found/i }),
    ).toBeInTheDocument();
  });
});
