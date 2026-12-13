import Modal from "../ui/modal";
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

export default function CancelBookingDialog({
  booking,
  onClose,
  onRefresh,
}: CancelBookingDialogProps) {
  const { run } = useApiAction(cancelBooking, "Unable to cancel this booking.");

  async function confirm() {
    const outcome = await run(booking.id);

    if (outcome.ok) {
      onClose();
      onRefresh();
    }
  }

  return (
    <Modal title="Cancel this booking?" onClose={onClose}>
      <p className="mt-2 font-medium break-words">{booking.event.name}</p>
      <p className="mt-1 text-sm text-foreground-secondary">
        {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}. The
        seats go back on sale.
      </p>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover"
        >
          Keep booking
        </button>
        <button
          type="button"
          onClick={confirm}
          className="rounded-lg bg-danger px-5 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          Yes, cancel booking
        </button>
      </div>
    </Modal>
  );
}
