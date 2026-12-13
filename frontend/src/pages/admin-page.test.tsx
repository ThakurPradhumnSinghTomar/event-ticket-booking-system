import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import AdminPage from "./admin-page";
import { listEvents } from "../services/event.service";
import { makeEvent } from "../test/event-factory";

vi.mock("../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/event.service")>()),
  listEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

describe("AdminPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(listEvents).mockResolvedValue([makeEvent()]);
  });

  it("lists events with every management tool", async () => {
    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "Event Management" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("article", { name: "Rock Music Festival" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create event" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Rock Music Festival" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add seats to Rock Music Festival" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancel event Rock Music Festival" }),
    ).toBeInTheDocument();
  });
});
