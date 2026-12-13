import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import ExplorePage from "./explore-page";
import MyBookingsPage from "./my-bookings-page";
import LoginPage from "./login-page";
import RegisterPage from "./register-page";
import AdminPage from "./admin-page";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/auth-context";

vi.mock("../services/booking.service", () => ({
  listMyBookings: vi.fn(() => new Promise(() => {})),
  cancelBooking: vi.fn(),
}));

describe("Application pages", () => {
  it("renders the Explore page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ExplorePage />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: /explore events/i }),
    ).toBeInTheDocument();
  });

  it("renders the My Bookings page", () => {
    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: /my bookings/i }),
    ).toBeInTheDocument();
  });

  it("renders the Login page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("renders the Register page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: /create your account/i }),
    ).toBeInTheDocument();
  });

  it("renders the Admin page", () => {
    render(<AdminPage />);
    expect(
      screen.getByRole("heading", { name: /event management/i }),
    ).toBeInTheDocument();
  });

  it("shows email and password fields on the Login page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("shows a sign-in button on the Login page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: /sign in/i }),
    ).toBeInTheDocument();
  });

  it("provides a link to the Register page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: /create an account/i }),
    ).toHaveAttribute("href", "/register");
  });

  it("shows email and password fields on the Register page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("shows a create-account button on the Register page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: /create account/i }),
    ).toBeInTheDocument();
  });

  it("provides a link to the Login page", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
