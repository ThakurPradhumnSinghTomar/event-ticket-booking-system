
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import ExplorePage from "./explore-page";
import MyBookingsPage from "./my-bookings-page";
import LoginPage from "./login-page";
import RegisterPage from "./register-page";
import AdminPage from "./admin-page";

describe("Application pages", () => {
  it("renders the Explore page", () => {
    render(<ExplorePage />);
    expect(
      screen.getByRole("heading", { name: /explore events/i }),
    ).toBeInTheDocument();
  });

  it("renders the My Bookings page", () => {
    render(<MyBookingsPage />);
    expect(
      screen.getByRole("heading", { name: /my bookings/i }),
    ).toBeInTheDocument();
  });

  it("renders the Login page", () => {
    render(<LoginPage />);
    expect(
      screen.getByRole("heading", { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it("renders the Register page", () => {
    render(<RegisterPage />);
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
});
