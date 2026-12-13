import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToastProvider } from "../../context/toast-context";

import AddSeatsDialog from "./add-seats-dialog";
import { addSeats } from "../../services/event.service";
import { axiosErrorWithResponse } from "../../test/axios-error";
import { makeEvent } from "../../test/event-factory";

vi.mock("../../services/event.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/event.service")>()),
  addSeats: vi.fn(),
}));

function renderDialog() {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  render(
    <AddSeatsDialog
      event={makeEvent({ seatsAvailable: 40 })}
      onClose={onClose}
      onRefresh={onRefresh}
    />,
  );

  return { onClose, onRefresh, user: userEvent.setup() };
}

const seats = () => screen.getByLabelText("Seats to add");
const submit = () => screen.getByRole("button", { name: "Add seats" });

describe("AddSeatsDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("names the event and shows its current seats", () => {
    renderDialog();

    const dialog = screen.getByRole("dialog", { name: "Add seats" });
    expect(dialog).toHaveTextContent("Rock Music Festival");
    expect(dialog).toHaveTextContent("40 seats available");
    expect(seats()).toHaveFocus();
  });

  it("shows how many seats there will be", async () => {
    const { user } = renderDialog();

    await user.type(seats(), "25");

    expect(screen.getByText("65 seats after adding")).toBeInTheDocument();
    expect(submit()).toBeEnabled();
  });

  it.each(["", "0", "-3", "2.5"])(
    "accepts only positive whole numbers, not %j",
    async (value) => {
      const { user } = renderDialog();

      if (value) {
        await user.type(seats(), value);
      }

      expect(submit()).toBeDisabled();
      if (value) {
        expect(
          screen.getByText("Enter a whole number of 1 or more."),
        ).toBeInTheDocument();
      }
      expect(addSeats).not.toHaveBeenCalled();
    },
  );

  describe("submitting", () => {
    it("adds the seats, closes and refreshes", async () => {
      vi.mocked(addSeats).mockResolvedValue(makeEvent());
      const { user, onClose, onRefresh } = renderDialog();

      await user.type(seats(), "25");
      await user.click(submit());

      expect(addSeats).toHaveBeenCalledExactlyOnceWith("event-1", 25);
      expect(onClose).toHaveBeenCalledOnce();
      expect(onRefresh).toHaveBeenCalledOnce();
    });

    it("adds once and cannot be closed while the request runs", async () => {
      let resolve!: (event: ReturnType<typeof makeEvent>) => void;
      vi.mocked(addSeats).mockReturnValue(
        new Promise((done) => (resolve = done)),
      );
      const { user, onClose } = renderDialog();
      await user.type(seats(), "25");

      await user.dblClick(submit());

      expect(addSeats).toHaveBeenCalledOnce();
      expect(screen.getByRole("button", { name: "Adding..." })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
      await user.keyboard("{Escape}");
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => resolve(makeEvent()));
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("shows the backend message and stays open when it fails", async () => {
      vi.mocked(addSeats).mockRejectedValue(
        axiosErrorWithResponse(403, {
          error: { code: "FORBIDDEN", message: "Admin access required" },
        }),
      );
      const { user, onClose, onRefresh } = renderDialog();
      await user.type(seats(), "25");

      await user.click(submit());

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Admin access required",
      );
      expect(onClose).not.toHaveBeenCalled();
      expect(onRefresh).not.toHaveBeenCalled();
      expect(submit()).toBeEnabled();
    });

    it("refreshes when the event no longer exists", async () => {
      vi.mocked(addSeats).mockRejectedValue(
        axiosErrorWithResponse(404, {
          error: { code: "EVENT_NOT_FOUND", message: "Event not found" },
        }),
      );
      const { user, onRefresh } = renderDialog();
      await user.type(seats(), "25");

      await user.click(submit());
      await screen.findByRole("alert");

      expect(onRefresh).toHaveBeenCalledOnce();
    });
  });
});

describe("AddSeatsDialog validation message", () => {
  it("is tied to the field it describes", async () => {
    vi.resetAllMocks();
    const user = userEvent.setup();
    render(
      <AddSeatsDialog
        event={makeEvent({ seatsAvailable: 40 })}
        onClose={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    await user.type(seats(), "0");

    expect(seats()).toBeInvalid();
    expect(seats()).toHaveAccessibleDescription(
      "Enter a whole number of 1 or more.",
    );
  });
});

describe("AddSeatsDialog toast", () => {
  it("announces that the seats were added", async () => {
    vi.resetAllMocks();
    vi.mocked(addSeats).mockResolvedValue(makeEvent());
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <AddSeatsDialog
          event={makeEvent({ seatsAvailable: 40 })}
          onClose={vi.fn()}
          onRefresh={vi.fn()}
        />
      </ToastProvider>,
    );

    await user.type(seats(), "5");
    await user.click(submit());

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Seats added.",
    );
  });
});
