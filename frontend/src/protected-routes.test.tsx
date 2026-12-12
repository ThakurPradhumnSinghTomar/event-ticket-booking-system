import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";

import AppRouter from "./app-router";
import { AuthProvider } from "./context/auth-context";
import { ThemeProvider } from "./context/theme-context";
import { getCurrentUser } from "./services/auth.service";

vi.mock("./services/auth.service", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

function CurrentPath() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ThemeProvider>
        <AuthProvider>
          <AppRouter />
          <CurrentPath />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function signInAs(role: "USER" | "ADMIN") {
  localStorage.setItem("token", "jwt-token");
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-123", role });
}

const heading = (name: RegExp) => screen.findByRole("heading", { name });
const path = () => screen.getByTestId("path").textContent;

describe("Protected routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it.each(["/my-bookings", "/admin"])(
    "redirects an anonymous visitor from %s to login",
    async (route) => {
      renderAt(route);

      expect(await heading(/welcome back/i)).toBeInTheDocument();
      expect(path()).toBe("/login");
    },
  );

  it.each([
    ["USER", "/my-bookings", /my bookings/i],
    ["ADMIN", "/my-bookings", /my bookings/i],
    ["ADMIN", "/admin", /event management/i],
  ] as const)("lets a %s open %s", async (role, route, title) => {
    signInAs(role);

    renderAt(route);

    expect(await heading(title)).toBeInTheDocument();
    expect(path()).toBe(route);
  });

  it("shows access denied, inside the layout, to a USER on /admin", async () => {
    signInAs("USER");

    renderAt("/admin");

    expect(await heading(/access denied/i)).toBeInTheDocument();
    expect(screen.getByText("AFTERGLOW")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /event management/i }),
    ).not.toBeInTheDocument();
  });

  it.each(["/my-bookings", "/admin"])(
    "waits without redirecting while the session loads on %s",
    (route) => {
      localStorage.setItem("token", "jwt-token");
      vi.mocked(getCurrentUser).mockReturnValue(new Promise(() => {}));

      renderAt(route);

      expect(screen.getByText(/checking your session/i)).toBeInTheDocument();
      expect(path()).toBe(route);
      expect(
        screen.queryByRole("heading", { name: /my bookings|event management/i }),
      ).not.toBeInTheDocument();
    },
  );

  it("redirects to login when the stored token is rejected", async () => {
    localStorage.setItem("token", "expired-token");
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("Unauthorized"));

    renderAt("/my-bookings");

    expect(await heading(/welcome back/i)).toBeInTheDocument();
  });

  it("leaves a protected page on logout", async () => {
    signInAs("USER");
    renderAt("/my-bookings");

    await userEvent.click(
      await screen.findByRole("button", { name: /log out/i }),
    );

    expect(await heading(/welcome back/i)).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it.each([
    ["/", /explore events/i],
    ["/login", /welcome back/i],
    ["/register", /create your account/i],
    ["/not-found", /page not found/i],
    ["/nope", /page not found/i],
  ])("keeps %s public", async (route, title) => {
    renderAt(route);

    expect(await heading(title)).toBeInTheDocument();
  });
});
