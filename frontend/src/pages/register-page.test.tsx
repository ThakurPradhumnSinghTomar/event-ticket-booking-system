
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RegisterPage from "./register-page";

const { registerMock, navigateMock } = vi.hoisted(() => ({
  registerMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("../context/use-auth", () => ({
  useAuth: () => ({
    register: registerMock,
  }),
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("react-router-dom")>();

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe("RegisterPage behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers with the entered email and password", async () => {
    registerMock.mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "newuser@example.com" },
    });

    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /create account/i }),
    );

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        email: "newuser@example.com",
        password: "password123",
      });
    });

    expect(navigateMock).toHaveBeenCalledWith("/login");
  });

  it("displays an error when registration fails", async () => {
    registerMock.mockRejectedValue(
      new Error("Email is already registered"),
    );

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "existing@example.com" },
    });

    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /create account/i }),
    );

    expect(
      await screen.findByText(/email is already registered/i),
    ).toBeInTheDocument();

    expect(navigateMock).not.toHaveBeenCalled();
  });
});
