import CardSkeletonGrid from "../ui/card-skeleton-grid";
import EventCard, { type AdminEventActions } from "./event-card";
import type { EventSummary } from "../../services/event.service";

interface EventListProps {
  events: EventSummary[];
  isLoading: boolean;
  error: string;
  emptyMessage: string;
  onRetry: () => void;
  onBook: (event: EventSummary) => void;
  admin?: AdminEventActions;
}

const messageClass = "py-16 text-center text-foreground-secondary";

export default function EventList({
  events,
  isLoading,
  error,
  emptyMessage,
  onRetry,
  onBook,
  admin,
}: EventListProps) {
  if (isLoading) {
    return <CardSkeletonGrid label="Loading events..." />;
  }

  if (error) {
    return (
      <div className="py-16 text-center">
        <p role="alert" className="text-danger">
          {error}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-hover"
        >
          Try again
        </button>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <p role="status" className={messageClass}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} onBook={onBook} admin={admin} />
        </li>
      ))}
    </ul>
  );
}
