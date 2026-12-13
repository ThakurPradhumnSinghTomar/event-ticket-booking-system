import { useId } from "react";
import { CalendarDays, MapPin } from "lucide-react";

import { hasStarted } from "../../lib/event-availability";
import { formatEventDate, formatPrice } from "../../lib/format";
import type { BookingWithEvent } from "../../services/booking.service";

interface BookingCardProps {
  booking: BookingWithEvent;
  /** Called when the user chooses to cancel this booking. */
  onCancel: (booking: BookingWithEvent) => void;
}

export default function BookingCard({ booking, onCancel }: BookingCardProps) {
  const titleId = useId();
  const { event } = booking;
  const isEventCancelled = event.status === "CANCELLED";
  const isBookingCancelled = booking.status === "CANCELLED";
  // The backend refuses both cases; hiding the button avoids a doomed click.
  const canCancel = !isBookingCancelled && !hasStarted(event.startsAt);

  return (
    <article
      aria-labelledby={titleId}
      className="lift rounded-2xl border border-border bg-surface p-6 hover:border-accent"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id={titleId} className="text-xl font-semibold break-words">
          {event.name}
        </h2>
        {isBookingCancelled && (
          <span className="rounded-full border border-danger px-3 py-1 text-xs font-semibold text-danger">
            Cancelled
          </span>
        )}
        {!isBookingCancelled && !isEventCancelled && (
          <span className="rounded-full bg-surface-hover px-3 py-1 text-xs font-semibold text-success">
            Confirmed
          </span>
        )}
      </div>

      {isEventCancelled && (
        <p className="mt-3 rounded-lg border border-danger px-3 py-2 text-sm font-medium text-danger">
          Event cancelled by organizer
        </p>
      )}

      <div className="mt-3 space-y-2 text-sm text-foreground-secondary">
        <p className="flex items-center gap-2">
          <CalendarDays size={16} aria-hidden="true" />
          <time dateTime={event.startsAt}>
            {formatEventDate(event.startsAt)}
          </time>
        </p>
        <p className="flex items-center gap-2">
          <MapPin size={16} aria-hidden="true" />
          {event.venue}
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <p className="text-sm text-foreground-secondary">
          {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
        </p>
        <p className="text-lg font-semibold">
          {formatPrice(booking.totalPrice)}
        </p>
      </div>

      {canCancel && (
        <button
          type="button"
          aria-label={`Cancel booking for ${event.name}`}
          onClick={() => onCancel(booking)}
          className="mt-5 w-full rounded-lg border border-danger px-4 py-3 text-sm font-semibold text-danger hover:bg-surface-hover"
        >
          Cancel
        </button>
      )}
    </article>
  );
}
