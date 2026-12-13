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

  describe("validation", () => {
    it("explains every missing field and sends nothing", async () => {
      const { user } = renderDialog();

      await user.click(submit());

      expect(createEvent).not.toHaveBeenCalled();
      expect(screen.getByText("Enter an event code.")).toBeInTheDocument();
      expect(screen.getByText("Enter an event name.")).toBeInTheDocument();
      expect(screen.getByText("Enter a venue.")).toBeInTheDocument();
      expect(screen.getByText("Choose a date and time.")).toBeInTheDocument();
      expect(screen.getByText("Enter a price of 0 or more.")).toBeInTheDocument();
      expect(
        screen.getByText("Enter a whole number of seats, 0 or more."),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Event code")).toBeInvalid();
    });

    it("treats blank spaces as missing", async () => {
      const { user } = renderDialog();
      await user.type(screen.getByLabelText("Event code"), "   ");

      await user.click(submit());

      expect(screen.getByText("Enter an event code.")).toBeInTheDocument();
    });

    it.each(["-1", "abc"])("rejects the price %j", async (price) => {
      const { user } = renderDialog();
      await fillValidForm(user);
      const field = screen.getByLabelText("Ticket price (₹)");
      await user.clear(field);
      fireEvent.change(field, { target: { value: price } });

      await user.click(submit());

      expect(createEvent).not.toHaveBeenCalled();
      expect(screen.getByText("Enter a price of 0 or more.")).toBeInTheDocument();
    });

    it.each(["-5", "2.5"])("rejects the seat count %j", async (seats) => {
      const { user } = renderDialog();
      await fillValidForm(user);
      fireEvent.change(screen.getByLabelText("Seats available"), {
        target: { value: seats },
      });

      await user.click(submit());

      expect(createEvent).not.toHaveBeenCalled();
      expect(
        screen.getByText("Enter a whole number of seats, 0 or more."),
      ).toBeInTheDocument();
    });

    it("clears a field's message once it is corrected", async () => {
      const { user } = renderDialog();
      await user.click(submit());
      expect(screen.getByText("Enter a venue.")).toBeInTheDocument();

      await user.type(screen.getByLabelText("Venue"), "Blue Hall");

      expect(screen.queryByText("Enter a venue.")).not.toBeInTheDocument();
    });
  });
});
