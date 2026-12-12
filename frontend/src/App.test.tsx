
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";
import { ThemeProvider } from "./context/theme-context";
import { AuthProvider } from "./context/auth-context";

describe("App", () => {
  it("renders the Explore page", () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>,
    );

    expect(
      screen.getByRole("heading", { name: /explore events/i }),
    ).toBeInTheDocument();
  });
});
