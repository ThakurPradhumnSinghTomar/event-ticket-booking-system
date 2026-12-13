import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import ExplorePage from "./explore-page";
import { listEvents } from "../services/event.service";
import { makeEvent } from "../test/event-factory";

const { auth } = vi.hoisted(() => ({
  auth: {
    isAuthenticated: true,
    isLoading: false,
    user: null as { role: "USER" | "ADMIN" } | null,
  },
}));

vi.mock("../context/use-auth", () => ({ useAuth: () => auth }));
vi.mock("../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/event.service")>()),
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <ExplorePage />
    </MemoryRouter>,
  );
}

describe("ExplorePage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.isAuthenticated = true;
    auth.isLoading = false;
    auth.user = { role: "USER" };
  });

  it("shows upcoming events to a signed-in user", async () => {
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);

    renderPage();

    expect(
      await screen.findByRole("article", { name: "Rock Music Festival" }),
    ).toBeInTheDocument();
  });

  it("says so when there are no upcoming events", async () => {
    vi.mocked(listEvents).mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText("No upcoming events yet."),
    ).toBeInTheDocument();
  });

  it("asks an anonymous visitor to sign in without calling the API", () => {
    auth.isAuthenticated = false;

    renderPage();

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(listEvents).not.toHaveBeenCalled();
  });

  it("waits for the session before deciding what to show", () => {
    auth.isAuthenticated = false;
    auth.isLoading = true;

    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent(/checking/i);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(listEvents).not.toHaveBeenCalled();
  });

  it("gives an admin the tools to manage events", async () => {
    auth.user = { role: "ADMIN" };
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);

    renderPage();

    expect(
      await screen.findByRole("button", { name: "Create event" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Rock Music Festival" }),
    ).toBeInTheDocument();
  });

  it("keeps the admin tools away from a regular user", async () => {
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);

    renderPage();

    await screen.findByRole("article", { name: "Rock Music Festival" });
    expect(
      screen.queryByRole("button", { name: "Create event" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit Rock Music Festival" }),
    ).not.toBeInTheDocument();
  });
});
