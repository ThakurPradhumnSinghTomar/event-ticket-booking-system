import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import EventFormDialog from "./event-form-dialog";
import { createEvent } from "../../services/event.service";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
}));

type User = ReturnType<typeof userEvent.setup>;

function renderDialog() {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  render(<EventFormDialog onClose={onClose} onRefresh={onRefresh} />);

  return { onClose, onRefresh, user: userEvent.setup() };
}

async function fillValidForm(user: User) {
  await user.type(screen.getByLabelText("Event code"), "EVT-JAZZ");
  await user.type(screen.getByLabelText("Event name"), "Jazz Night");
  await user.type(screen.getByLabelText("Venue"), "Blue Hall");
  await user.selectOptions(screen.getByLabelText("Category"), "THEATRE");
  fireEvent.change(screen.getByLabelText("Date and time"), {
    target: { value: "2099-07-01T19:30" },
  });
  await user.type(screen.getByLabelText("Ticket price (₹)"), "750");
  await user.type(screen.getByLabelText("Seats available"), "120");
}

const submit = () => screen.getByRole("button", { name: "Create event" });

describe("EventFormDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("creating an event", () => {
    it("opens a labelled dialog with focus on the first field", () => {
      renderDialog();

      expect(
        screen.getByRole("dialog", { name: "Create event" }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Event code")).toHaveFocus();
    });

    it("sends the entered details, then closes and refreshes the list", async () => {
      vi.mocked(createEvent).mockResolvedValue(makeEvent());
      const { user, onClose, onRefresh } = renderDialog();
      await fillValidForm(user);

      await user.click(submit());

      expect(createEvent).toHaveBeenCalledOnce();
      expect(createEvent).toHaveBeenCalledWith({
        code: "EVT-JAZZ",
        name: "Jazz Night",
        venue: "Blue Hall",
        category: "THEATRE",
        startsAt: new Date("2099-07-01T19:30").toISOString(),
        price: 750,
        seatsAvailable: 120,
      });
      expect(onClose).toHaveBeenCalledOnce();
      expect(onRefresh).toHaveBeenCalledOnce();
    });
  });
});
