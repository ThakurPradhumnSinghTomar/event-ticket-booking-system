import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LoginPage from "./login-page";
import {
  axiosErrorWithResponse,
  axiosNetworkError,
} from "../test/axios-error";

const { loginMock, navigateMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("../context/use-auth", () => ({
  useAuth: () => ({
    login: loginMock,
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

describe("LoginPage behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs in with the entered email and password", async () => {
    loginMock.mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "user@example.com" },
    });

    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    });

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "password123",
      });
    });

    expect(navigateMock).toHaveBeenCalledWith("/");
  });

  it("displays an error when login fails", async () => {
    loginMock.mockRejectedValue(new Error("Invalid email or password"));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "user@example.com" },
    });

    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "wrongpassword" },
    });

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText(/invalid email or password/i),
    ).toBeInTheDocument();

    expect(navigateMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      "invalid credentials",
      axiosErrorWithResponse(401, { error: { code: "UNAUTHORIZED", message: "Invalid email or password" } }),
      "Invalid email or password",
    ],
    ["a network failure", axiosNetworkError(), "Unable to reach the server"],
    ["an unknown error", null, "Unable to sign in. Please try again."],
  ])("shows a useful message for %s", async (_label, failure, message) => {
    loginMock.mockRejectedValue(failure);

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
