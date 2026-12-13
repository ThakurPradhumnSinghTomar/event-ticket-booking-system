import { useState } from "react";

import Modal from "../ui/modal";
import { useToast } from "../../context/use-toast";
import { useApiAction } from "../../hooks/use-api-action";
import { addSeats, type EventSummary } from "../../services/event.service";

interface AddSeatsDialogProps {
  event: EventSummary;
  onClose: () => void;
  /** Asks the page to reload events after the seat count may have changed. */
  onRefresh: () => void;
}

function seatsText(count: number) {
  return `${count} ${count === 1 ? "seat" : "seats"}`;
}

export default function AddSeatsDialog({
  event,
  onClose,
  onRefresh,
}: AddSeatsDialogProps) {
  const [value, setValue] = useState("");
  const { notify } = useToast();
  const { run, isRunning, error } = useApiAction(
    addSeats,
    "Unable to add seats.",
  );

  const count = Number(value);
  const isValid = value.trim() !== "" && Number.isInteger(count) && count >= 1;

  async function submit() {
    const outcome = await run(event.id, count);

    if (outcome.ok) {
      notify("Seats added.");
      onClose();
      onRefresh();
    } else if (outcome.code === "EVENT_NOT_FOUND") {
      onRefresh();
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose} canClose={!isRunning}>
      <p className="mt-2 font-medium break-words">{event.name}</p>
      <p className="mt-1 text-sm text-foreground-secondary">
        {seatsText(event.seatsAvailable)} available
      </p>

      <div className="mt-6">
        <label htmlFor="seats-to-add" className="block text-sm font-medium">
          Seats to add
        </label>
        <input
          id="seats-to-add"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          autoFocus
          disabled={isRunning}
          aria-invalid={value !== "" && !isValid}
          aria-describedby={
            value !== "" && !isValid ? "seats-to-add-error" : undefined
          }
          value={value}
          onChange={(changeEvent) => setValue(changeEvent.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-border bg-surface px-3"
        />
        {value !== "" && !isValid && (
          <p id="seats-to-add-error" className="mt-2 text-sm text-danger">
            Enter a whole number of 1 or more.
          </p>
        )}
        {isValid && (
          <p className="mt-2 text-sm text-foreground-secondary">
            {seatsText(event.seatsAvailable + count)} after adding
          </p>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-danger px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isRunning}
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Close
        </button>
        <button
          type="button"
          disabled={!isValid || isRunning}
          onClick={submit}
          className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent"
        >
          {isRunning ? "Adding..." : "Add seats"}
        </button>
      </div>
    </Modal>
  );
}
