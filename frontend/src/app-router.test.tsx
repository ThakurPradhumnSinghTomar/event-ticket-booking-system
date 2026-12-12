
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "./context/theme-context";
import AppRouter from "./app-router";
import { AuthProvider } from "./context/auth-context";
import { getCurrentUser } from "./services/auth.service";

vi.mock("./services/auth.service", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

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

vi.mock("./services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./services/event.service")>()),
  listEvents: vi.fn().mockResolvedValue([]),
}));

describe("AppRouter", () => {
  // /my-bookings and /admin are protected, so render these cases as an admin.
  beforeEach(() => {
    localStorage.setItem("token", "jwt-token");
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
    });
  });

  it("renders the Explore page at /", () => {
    renderAtRoute("/");
    expect(
      screen.getByRole("heading", { name: /explore events/i }),
    ).toBeInTheDocument();
  });

  it("renders My Bookings at /my-bookings", async () => {
    renderAtRoute("/my-bookings");
    expect(
      await screen.findByRole("heading", { name: /my bookings/i }),
    ).toBeInTheDocument();
  });

  it("renders the Admin page at /admin", async () => {
    renderAtRoute("/admin");
    expect(
      await screen.findByRole("heading", { name: /event management/i }),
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
