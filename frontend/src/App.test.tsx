
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import { ThemeProvider } from "./context/theme-context";
import { AuthProvider } from "./context/auth-context";
import { mockReducedMotion } from "./test/match-media";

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

  it("ripples buttons when they are pressed", () => {
    mockReducedMotion(false);
    render(
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>,
    );
    const toggle = screen.getByRole("button", { name: /switch to/i });

    fireEvent.pointerDown(toggle, { clientX: 5, clientY: 5 });

    expect(toggle).toHaveClass("is-rippling");
  });
});
