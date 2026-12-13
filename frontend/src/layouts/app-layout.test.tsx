import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "../context/theme-context";
import AppLayout from "./app-layout";
import { AuthProvider } from "../context/auth-context";
import { getCurrentUser } from "../services/auth.service";

vi.mock("../services/auth.service", () => ({
  getCurrentUser: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

function renderLayout() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppLayout />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe("AppLayout", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("offers a sign-in link to anonymous visitors", () => {
    renderLayout();

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.queryByRole("button", { name: /log out/i }),
    ).not.toBeInTheDocument();
  });

  it("lets a signed-in user log out", async () => {
    localStorage.setItem("token", "jwt-token");
    vi.mocked(getCurrentUser).mockResolvedValue({ id: "u1", role: "USER" });
    const user = userEvent.setup();
    renderLayout();

    await user.click(await screen.findByRole("button", { name: /log out/i }));

    expect(localStorage.getItem("token")).toBeNull();
    expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument();
  });

  it("renders the application brand and primary navigation", () => {
    renderLayout();

    expect(screen.getByText("AFTERGLOW")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /explore/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /my bookings/i })).toHaveLength(
      2,
    );
  });

  it("allows the user to toggle the theme", async () => {
    const user = userEvent.setup();

    renderLayout();

    expect(document.documentElement.dataset.theme).toBe("dark");

    await user.click(
      screen.getByRole("button", { name: /switch to light theme/i }),
    );

    expect(document.documentElement.dataset.theme).toBe("light");
  });

  describe("Admin link", () => {
    it("is shown to admins in both navigation bars", async () => {
      localStorage.setItem("token", "jwt-token");
      vi.mocked(getCurrentUser).mockResolvedValue({ id: "a1", role: "ADMIN" });
      renderLayout();

      const links = await screen.findAllByRole("link", { name: "Admin" });

      expect(links).toHaveLength(2);
      for (const link of links) {
        expect(link).toHaveAttribute("href", "/admin");
      }
    });

    it("is hidden from regular users", async () => {
      localStorage.setItem("token", "jwt-token");
      vi.mocked(getCurrentUser).mockResolvedValue({ id: "u1", role: "USER" });
      renderLayout();

      await screen.findByRole("button", { name: /log out/i });

      expect(
        screen.queryByRole("link", { name: "Admin" }),
      ).not.toBeInTheDocument();
    });

    it("is hidden from anonymous visitors", () => {
      renderLayout();

      expect(
        screen.queryByRole("link", { name: "Admin" }),
      ).not.toBeInTheDocument();
    });
  });

  it("offers a skip link that leads to the main content", async () => {
    renderLayout();

    await userEvent.setup().tab();

    const skipLink = screen.getByRole("link", { name: "Skip to main content" });

    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("gives the navigation and sign-in links press effects", () => {
    renderLayout();

    for (const link of [
      ...screen.getAllByRole("link", { name: "Explore" }),
      ...screen.getAllByRole("link", { name: "My Bookings" }),
      screen.getByRole("link", { name: /sign in/i }),
    ]) {
      expect(link).toHaveClass("press");
    }
  });
});
