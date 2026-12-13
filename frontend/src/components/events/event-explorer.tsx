import { useState } from "react";

import AddSeatsDialog from "../admin/add-seats-dialog";
import CancelEventDialog from "../admin/cancel-event-dialog";
import EventFormDialog from "../admin/event-form-dialog";
import BookTicketDialog from "../bookings/book-ticket-dialog";
import EventFilters from "./event-filters";
import EventList from "./event-list";
import { useEventFilters } from "../../hooks/use-event-filters";
import { useEvents } from "../../hooks/use-events";
import type { EventSummary } from "../../services/event.service";

interface EventExplorerProps {
  /** Shows the tools for creating and managing events. */
  isAdmin?: boolean;
}

export default function EventExplorer({ isAdmin = false }: EventExplorerProps) {
  const { filters, ...form } = useEventFilters();
  const { events, isLoading, error, retry, refresh } = useEvents(filters);
  const isFiltered = Object.keys(filters).length > 0;
  const [bookingEvent, setBookingEvent] = useState<EventSummary | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventSummary | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventSummary | null>(null);
  const [cancellingEvent, setCancellingEvent] = useState<EventSummary | null>(
    null,
  );

  // Show the freshest copy of the event, so seat counts in the dialog follow
  // each refresh. Fall back to what was clicked if it left the list.
  const dialogEvent =
    events.find((event) => event.id === bookingEvent?.id) ?? bookingEvent;

  const seatsDialogEvent =
    events.find((event) => event.id === seatsEvent?.id) ?? seatsEvent;

  return (
    <>
      {isAdmin && (
        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            Create event
          </button>
        </div>
      )}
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
        admin={
          isAdmin
            ? {
                onEdit: setEditingEvent,
                onAddSeats: setSeatsEvent,
                onCancelEvent: setCancellingEvent,
              }
            : undefined
        }
      />
      {isCreating && (
        <EventFormDialog
          onClose={() => setIsCreating(false)}
          onRefresh={refresh}
        />
      )}
      {editingEvent && (
        <EventFormDialog
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onRefresh={refresh}
        />
      )}
      {cancellingEvent && (
        <CancelEventDialog
          event={cancellingEvent}
          onClose={() => setCancellingEvent(null)}
          onRefresh={refresh}
        />
      )}
      {seatsDialogEvent && (
        <AddSeatsDialog
          event={seatsDialogEvent}
          onClose={() => setSeatsEvent(null)}
          onRefresh={refresh}
        />
      )}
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
