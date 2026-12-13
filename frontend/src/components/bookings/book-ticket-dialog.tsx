import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import Modal from "../ui/modal";
import { useApiAction } from "../../hooks/use-api-action";
import {
  BOOKING_BLOCK_MESSAGES,
  getBookingBlock,
} from "../../lib/event-availability";
import { formatPrice, multiplyPrice } from "../../lib/format";
import { bookEvent, type Booking } from "../../services/booking.service";
import type { EventSummary } from "../../services/event.service";

interface BookTicketDialogProps {
  event: EventSummary;
  onClose: () => void;
  /** Asks the page to reload seat counts after the booking state changed. */
  onRefresh: () => void;
}

/** Failures after which the seat counts on screen may be out of date. */
const SEAT_STATE_CODES = new Set([
  "INSUFFICIENT_SEATS",
  "BOOKING_UNAVAILABLE",
  "EVENT_NOT_BOOKABLE",
  "EVENT_NOT_FOUND",
]);

const stepButtonClass =
  "flex h-11 w-11 items-center justify-center rounded-lg border border-border hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent";

export default function BookTicketDialog({
  event,
  onClose,
  onRefresh,
}: BookTicketDialogProps) {
  const [value, setValue] = useState("1");
  const [booking, setBooking] = useState<Booking | null>(null);
  const { run, isRunning, error } = useApiAction(
    bookEvent,
    "Unable to book tickets.",
  );
  const maxTickets = event.seatsAvailable;

  // The event can change under an open dialog, for example after a refresh.
  const block = getBookingBlock(event);

  const count = Number(value);
  const isValid =
    block === null &&
    value.trim() !== "" &&
    Number.isInteger(count) &&
    count >= 1 &&
    count <= maxTickets;

  function step(change: number) {
    const current = Number.isInteger(count) ? count : 1;

    setValue(String(Math.min(Math.max(current + change, 1), maxTickets)));
  }

  async function submit() {
    const outcome = await run(event.id, count);

    if (outcome.ok) {
      setBooking(outcome.data);
      onRefresh();
    } else if (outcome.code && SEAT_STATE_CODES.has(outcome.code)) {
      onRefresh();
    }
  }

  if (booking) {
    return (
      <Modal title="Book tickets" onClose={onClose}>
        <p role="status" className="mt-2 font-semibold text-success">
          Booking confirmed
        </p>
        <p className="mt-2 text-foreground-secondary">
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} for{" "}
          {event.name}. Total {formatPrice(booking.totalPrice)}.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to="/my-bookings"
            className="press rounded-lg border border-border px-5 py-3 text-center text-sm font-semibold hover:bg-surface-hover"
          >
            View my bookings
          </Link>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Book tickets" onClose={onClose} canClose={!isRunning}>
      <p className="mt-2 font-medium break-words">{event.name}</p>
      <p className="mt-1 text-sm text-foreground-secondary">
        {formatPrice(event.price)} per ticket
      </p>

      <div className="mt-6">
        <label htmlFor="ticket-count" className="block text-sm font-medium">
          Number of tickets
        </label>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            aria-label="Decrease tickets"
            className={stepButtonClass}
            disabled={isRunning || block !== null || (isValid && count <= 1)}
            onClick={() => step(-1)}
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={maxTickets}
            step={1}
            autoFocus
            disabled={isRunning}
            aria-invalid={!isValid}
            aria-describedby={!isValid ? "ticket-count-error" : undefined}
            value={value}
            onChange={(changeEvent) => setValue(changeEvent.target.value)}
            className="h-11 w-24 rounded-lg border border-border bg-surface px-3 text-center"
          />
          <button
            type="button"
            aria-label="Increase tickets"
            className={stepButtonClass}
            disabled={
              isRunning || block !== null || (isValid && count >= maxTickets)
            }
            onClick={() => step(1)}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
        {block ? (
          <p className="mt-2 text-sm text-danger">
            {BOOKING_BLOCK_MESSAGES[block]}
          </p>
        ) : (
          !isValid && (
            <p id="ticket-count-error" className="mt-2 text-sm text-danger">
              Enter a whole number from 1 to {maxTickets}.
            </p>
          )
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

      <p
        aria-live="polite"
        className="mt-6 flex items-baseline justify-between text-lg"
      >
        Total
        <strong>
          {isValid ? formatPrice(multiplyPrice(event.price, count)) : "—"}
        </strong>
      </p>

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
          {isRunning ? "Booking..." : "Confirm booking"}
        </button>
      </div>
    </Modal>
  );
}
