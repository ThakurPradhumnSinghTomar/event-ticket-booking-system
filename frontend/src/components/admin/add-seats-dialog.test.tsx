import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AddSeatsDialog from "./add-seats-dialog";
import { addSeats } from "../../services/event.service";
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
});
