import { useState } from "react";

import BookTicketDialog from "../bookings/book-ticket-dialog";
import EventFilters from "./event-filters";
import EventList from "./event-list";
import { useEventFilters } from "../../hooks/use-event-filters";
import { useEvents } from "../../hooks/use-events";
import type { EventSummary } from "../../services/event.service";

export default function EventExplorer() {
  const { filters, ...form } = useEventFilters();
  const { events, isLoading, error, retry, refresh } = useEvents(filters);
  const isFiltered = Object.keys(filters).length > 0;
  const [bookingEvent, setBookingEvent] = useState<EventSummary | null>(null);

  // Show the freshest copy of the event, so seat counts in the dialog follow
  // each refresh. Fall back to what was clicked if it left the list.
  const dialogEvent =
    events.find((event) => event.id === bookingEvent?.id) ?? bookingEvent;

  return (
    <>
      <EventFilters {...form} />
      <EventList
        events={events}
        isLoading={isLoading}
        error={error}
        emptyMessage={
          isFiltered
            ? "No events match your filters."
            : "No upcoming events yet."
        }
        onRetry={retry}
        onBook={setBookingEvent}
      />
      {dialogEvent && (
        <BookTicketDialog
          event={dialogEvent}
          onClose={() => setBookingEvent(null)}
          onRefresh={refresh}
        />
      )}
    </>
  );
}
