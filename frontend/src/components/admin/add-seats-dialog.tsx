import { useState } from "react";

import Modal from "../ui/modal";
import type { EventSummary } from "../../services/event.service";

interface AddSeatsDialogProps {
  event: EventSummary;
  onClose: () => void;
  /** Asks the page to reload events after the seat count may have changed. */
  onRefresh: () => void;
}

function seatsText(count: number) {
  return `${count} ${count === 1 ? "seat" : "seats"}`;
}

export default function AddSeatsDialog({ event, onClose }: AddSeatsDialogProps) {
  const [value, setValue] = useState("");

  const count = Number(value);
  const isValid = value.trim() !== "" && Number.isInteger(count) && count >= 1;

  return (
    <Modal title="Add seats" onClose={onClose}>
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
          value={value}
          onChange={(changeEvent) => setValue(changeEvent.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-border bg-surface px-3"
        />
        {value !== "" && !isValid && (
          <p className="mt-2 text-sm text-danger">
            Enter a whole number of 1 or more.
          </p>
        )}
        {isValid && (
          <p className="mt-2 text-sm text-foreground-secondary">
            {seatsText(event.seatsAvailable + count)} after adding
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover"
        >
          Close
        </button>
        <button
          type="button"
          disabled={!isValid}
          className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent"
        >
          Add seats
        </button>
      </div>
    </Modal>
  );
}
