import EventList from "./event-list";
import { useEvents } from "../../hooks/use-events";
import type { EventFilters } from "../../services/event.service";

const NO_FILTERS: EventFilters = {};

export default function EventExplorer() {
  const { events, isLoading, error, retry } = useEvents(NO_FILTERS);

  return (
    <EventList
      events={events}
      isLoading={isLoading}
      error={error}
      emptyMessage="No upcoming events yet."
      onRetry={retry}
    />
  );
}
