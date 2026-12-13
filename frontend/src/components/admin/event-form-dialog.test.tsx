import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToastProvider } from "../../context/toast-context";

import EventFormDialog from "./event-form-dialog";
import {
  createEvent,
  updateEvent,
  type EventSummary,
} from "../../services/event.service";
import { axiosErrorWithResponse } from "../../test/axios-error";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
}));

type User = ReturnType<typeof userEvent.setup>;

function renderDialog(event?: EventSummary) {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  render(
    <EventFormDialog event={event} onClose={onClose} onRefresh={onRefresh} />,
  );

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

  describe("when the server refuses", () => {
    it("shows a duplicate code on the code field and keeps the dialog open", async () => {
      vi.mocked(createEvent).mockRejectedValue(
        axiosErrorWithResponse(409, {
          error: {
            code: "DUPLICATE_EVENT_CODE",
            message: "An event with this code already exists",
            details: [],
          },
        }),
      );
      const { user, onClose, onRefresh } = renderDialog();
      await fillValidForm(user);

      await user.click(submit());

      expect(
        await screen.findByText("An event with this code already exists"),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Event code")).toBeInvalid();
      expect(screen.getByLabelText("Event code")).toHaveAccessibleDescription(
        "An event with this code already exists",
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(onRefresh).not.toHaveBeenCalled();
    });

    it("lets the admin fix the code and try again", async () => {
      vi.mocked(createEvent)
        .mockRejectedValueOnce(
          axiosErrorWithResponse(409, {
            error: {
              code: "DUPLICATE_EVENT_CODE",
              message: "An event with this code already exists",
              details: [],
            },
          }),
        )
        .mockResolvedValueOnce(makeEvent());
      const { user, onClose } = renderDialog();
      await fillValidForm(user);
      await user.click(submit());
      await screen.findByText("An event with this code already exists");

      await user.type(screen.getByLabelText("Event code"), "-2");

      expect(
        screen.queryByText("An event with this code already exists"),
      ).not.toBeInTheDocument();
      await user.click(submit());
      expect(createEvent).toHaveBeenLastCalledWith(
        expect.objectContaining({ code: "EVT-JAZZ-2" }),
      );
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("shows any other backend message in the dialog", async () => {
      vi.mocked(createEvent).mockRejectedValue(
        axiosErrorWithResponse(403, {
          error: {
            code: "FORBIDDEN",
            message: "Admin access required",
            details: [],
          },
        }),
      );
      const { user, onClose } = renderDialog();
      await fillValidForm(user);

      await user.click(submit());

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Admin access required",
      );
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe("while saving", () => {
    it("locks the form so one click cannot create two events", async () => {
      let finish: (event: ReturnType<typeof makeEvent>) => void = () => {};
      vi.mocked(createEvent).mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { user, onClose } = renderDialog();
      await fillValidForm(user);

      await user.click(submit());

      const saving = screen.getByRole("button", { name: "Creating..." });
      expect(saving).toBeDisabled();
      expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
      expect(screen.getByLabelText("Event code")).toBeDisabled();
      await user.keyboard("{Escape}");
      expect(onClose).not.toHaveBeenCalled();
      await user.click(saving);
      expect(createEvent).toHaveBeenCalledOnce();

      await act(async () => finish(makeEvent()));
      expect(onClose).toHaveBeenCalledOnce();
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

  describe("editing an event", () => {
    // Built from local parts so the expected field value does not depend on
    // the time zone the tests run in.
    const existing = makeEvent({
      id: "event-9",
      code: "EVT-OLD",
      name: "Old Name",
      venue: "Old Venue",
      category: "SPORTS",
      startsAt: new Date(2099, 5, 15, 18, 30).toISOString(),
      price: "499.50",
      seatsAvailable: 40,
    });

    it("opens with the event's current details", () => {
      renderDialog(existing);

      expect(
        screen.getByRole("dialog", { name: "Edit event" }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Event code")).toHaveValue("EVT-OLD");
      expect(screen.getByLabelText("Event name")).toHaveValue("Old Name");
      expect(screen.getByLabelText("Venue")).toHaveValue("Old Venue");
      expect(screen.getByLabelText("Category")).toHaveValue("SPORTS");
      expect(screen.getByLabelText("Date and time")).toHaveValue(
        "2099-06-15T18:30",
      );
      expect(screen.getByLabelText("Ticket price (₹)")).toHaveValue(499.5);
      expect(screen.getByLabelText("Seats available")).toHaveValue(40);
    });

    it("saves the changes to that event, then closes and refreshes", async () => {
      vi.mocked(updateEvent).mockResolvedValue(existing);
      const { user, onClose, onRefresh } = renderDialog(existing);
      const name = screen.getByLabelText("Event name");
      await user.clear(name);
      await user.type(name, "New Name");

      await user.click(screen.getByRole("button", { name: "Save changes" }));

      expect(createEvent).not.toHaveBeenCalled();
      expect(updateEvent).toHaveBeenCalledOnce();
      expect(updateEvent).toHaveBeenCalledWith("event-9", {
        code: "EVT-OLD",
        name: "New Name",
        venue: "Old Venue",
        category: "SPORTS",
        startsAt: existing.startsAt,
        price: 499.5,
        seatsAvailable: 40,
      });
      expect(onClose).toHaveBeenCalledOnce();
      expect(onRefresh).toHaveBeenCalledOnce();
    });

    it("reports a duplicate code on the code field", async () => {
      vi.mocked(updateEvent).mockRejectedValue(
        axiosErrorWithResponse(409, {
          error: {
            code: "DUPLICATE_EVENT_CODE",
            message: "An event with this code already exists",
            details: [],
          },
        }),
      );
      const { user } = renderDialog(existing);

      await user.click(screen.getByRole("button", { name: "Save changes" }));

      expect(await screen.findByLabelText("Event code")).toBeInvalid();
    });

    it("refreshes the list when the event no longer exists", async () => {
      vi.mocked(updateEvent).mockRejectedValue(
        axiosErrorWithResponse(404, {
          error: { code: "EVENT_NOT_FOUND", message: "Event not found", details: [] },
        }),
      );
      const { user, onClose, onRefresh } = renderDialog(existing);

      await user.click(screen.getByRole("button", { name: "Save changes" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Event not found",
      );
      expect(onRefresh).toHaveBeenCalledOnce();
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});

describe("EventFormDialog toast", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("announces that the event was created", async () => {
    vi.mocked(createEvent).mockResolvedValue(makeEvent());
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <EventFormDialog onClose={vi.fn()} onRefresh={vi.fn()} />
      </ToastProvider>,
    );
    await fillValidForm(user);

    await user.click(submit());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Event created.",
    );
  });

  it("announces that the event was updated", async () => {
    vi.mocked(updateEvent).mockResolvedValue(makeEvent());
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <EventFormDialog
          event={makeEvent()}
          onClose={vi.fn()}
          onRefresh={vi.fn()}
        />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Event updated.",
    );
  });
});
