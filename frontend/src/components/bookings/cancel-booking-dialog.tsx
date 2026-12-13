import { useState } from "react";

import Modal from "../ui/modal";
import { useToast } from "../../context/use-toast";
import { useApiAction } from "../../hooks/use-api-action";
import {
  cancelBooking,
  type BookingWithEvent,
} from "../../services/booking.service";

interface CancelBookingDialogProps {
  booking: BookingWithEvent;
  onClose: () => void;
  /** Asks the page to reload its bookings after the cancellation was tried. */
  onRefresh: () => void;
}

/** Outcomes that trying again cannot change. */
const FINAL_FAILURE_CODES = new Set([
  "BOOKING_ALREADY_CANCELLED",
  "EVENT_ALREADY_STARTED",
  "BOOKING_NOT_FOUND",
  "FORBIDDEN",
]);

export default function CancelBookingDialog({
  booking,
  onClose,
  onRefresh,
}: CancelBookingDialogProps) {
  const [isFinalFailure, setIsFinalFailure] = useState(false);
  const { notify } = useToast();
  const { run, isRunning, error } = useApiAction(
    cancelBooking,
    "Unable to cancel this booking.",
  );

  async function confirm() {
    const outcome = await run(booking.id);

    if (outcome.ok) {
      notify("Booking cancelled.");
      onClose();
      onRefresh();
      return;
    }

    // The booking may already be cancelled or started, so show what is true.
    setIsFinalFailure(
      outcome.code !== undefined && FINAL_FAILURE_CODES.has(outcome.code),
    );
    onRefresh();
  }

  return (
    <Modal title="Cancel this booking?" onClose={onClose} canClose={!isRunning}>
      <p className="mt-2 font-medium break-words">{booking.event.name}</p>
      <p className="mt-1 text-sm text-foreground-secondary">
        {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}. The
        seats go back on sale.
      </p>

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
          autoFocus
          disabled={isRunning}
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isFinalFailure ? "Close" : "Keep booking"}
        </button>
        {!isFinalFailure && (
          <button
            type="button"
            disabled={isRunning}
            onClick={confirm}
            className="rounded-lg bg-danger px-5 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? "Cancelling..." : "Yes, cancel booking"}
          </button>
        )}
      </div>
    </Modal>
  );
}
