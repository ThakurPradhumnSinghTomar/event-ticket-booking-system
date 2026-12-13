import { useId } from "react";
import { CalendarDays, MapPin } from "lucide-react";

import {
  formatCategory,
  formatEventDate,
  formatPrice,
} from "../../lib/format";
import {
  BOOKING_BLOCK_MESSAGES,
  getBookingBlock,
} from "../../lib/event-availability";
import type { EventSummary } from "../../services/event.service";

/** Handlers for the admin-only controls; omit them for everyone else. */
export interface AdminEventActions {
  onEdit: (event: EventSummary) => void;
  onAddSeats: (event: EventSummary) => void;
  onCancelEvent: (event: EventSummary) => void;
}

interface EventCardProps {
  event: EventSummary;
  /** Called when the user chooses to book tickets for this event. */
  onBook: (event: EventSummary) => void;
  admin?: AdminEventActions;
}

const adminButtonClass =
  "rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-surface-hover";

function seatsLabel(seats: number) {
  if (seats === 0) {
    return "Sold out";
  }

  return `${seats} ${seats === 1 ? "seat" : "seats"} available`;
}

export default function EventCard({ event, onBook, admin }: EventCardProps) {
  const titleId = useId();
  const reasonId = useId();
  const block = getBookingBlock(event);

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent"
    >
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface-hover px-3 py-1 font-semibold text-accent">
            {formatCategory(event.category)}
          </span>
          {event.status === "CANCELLED" && (
            <span className="rounded-full border border-danger px-3 py-1 font-semibold text-danger">
              Cancelled
            </span>
          )}
        </span>
        <span className="font-mono text-foreground-muted">{event.code}</span>
      </div>

      <h2 id={titleId} className="mt-4 text-xl font-semibold break-words">
        {event.name}
      </h2>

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

      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <p className="text-lg font-semibold">{formatPrice(event.price)}</p>
        <p
          className={`text-sm ${
            event.seatsAvailable === 0
              ? "font-semibold text-danger"
              : "text-foreground-secondary"
          }`}
        >
          {seatsLabel(event.seatsAvailable)}
        </p>
      </div>

      <button
        type="button"
        disabled={block !== null}
        aria-describedby={block ? reasonId : undefined}
        onClick={() => onBook(event)}
        className="mt-5 w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent"
      >
        Book
      </button>
      {block && (
        <p
          id={reasonId}
          className="mt-2 text-center text-sm text-foreground-secondary"
        >
          {BOOKING_BLOCK_MESSAGES[block]}
        </p>
      )}

      {admin && event.status === "ACTIVE" && (
        <div
          role="group"
          aria-label={`Admin actions for ${event.name}`}
          className="mt-4 flex flex-wrap gap-2 border-t border-border-subtle pt-4"
        >
          <button
            type="button"
            aria-label={`Edit ${event.name}`}
            onClick={() => admin.onEdit(event)}
            className={adminButtonClass}
          >
            Edit
          </button>
          <button
            type="button"
            aria-label={`Add seats to ${event.name}`}
            onClick={() => admin.onAddSeats(event)}
            className={adminButtonClass}
          >
            Add seats
          </button>
          <button
            type="button"
            aria-label={`Cancel event ${event.name}`}
            onClick={() => admin.onCancelEvent(event)}
            className={`${adminButtonClass} text-danger`}
          >
            Cancel event
          </button>
        </div>
      )}
    </article>
  );
}
