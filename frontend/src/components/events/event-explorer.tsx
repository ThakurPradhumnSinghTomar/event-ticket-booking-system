import EventFilters from "./event-filters";
import EventList from "./event-list";
import { useEventFilters } from "../../hooks/use-event-filters";
import { useEvents } from "../../hooks/use-events";

export default function EventExplorer() {
  const { filters, ...form } = useEventFilters();
  const { events, isLoading, error, retry } = useEvents(filters);
  const isFiltered = Object.keys(filters).length > 0;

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
        onBook={() => undefined}
      />
    </>
  );
}
