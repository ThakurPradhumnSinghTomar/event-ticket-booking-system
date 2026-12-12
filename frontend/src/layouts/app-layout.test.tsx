import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "../context/theme-context";
import AppLayout from "./app-layout";

function renderLayout() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <AppLayout />
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe("AppLayout", () => {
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
});
