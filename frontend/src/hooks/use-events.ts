import { useEffect, useState } from "react";

import { getApiErrorMessage } from "../lib/api-error";
import {
  listEvents,
  searchEvents,
  type EventFilters,
  type EventSummary,
} from "../services/event.service";

interface Result {
  filters: EventFilters;
  attempt: number;
  events: EventSummary[];
  error: string;
}

/**
 * Loads upcoming events, searching when any filter is set.
 * `filters` must keep the same identity between renders until it changes.
 */
export function useEvents(filters: EventFilters) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let isStale = false;
    const hasFilters = Object.keys(filters).length > 0;
    const settle = (events: EventSummary[], error: string) => {
      if (!isStale) {
        setResult({ filters, attempt, events, error });
      }
    };

    (hasFilters ? searchEvents(filters) : listEvents()).then(
      (events) => settle(events, ""),
      (error: unknown) =>
        settle([], getApiErrorMessage(error, "Unable to load events.")),
    );

    return () => {
      isStale = true;
    };
  }, [filters, attempt]);

  // Loading until the stored result belongs to the current request.
  const isLoading =
    result?.filters !== filters || result.attempt !== attempt;

  return {
    events: isLoading ? [] : result.events,
    error: isLoading ? "" : result.error,
    isLoading,
    retry: () => setAttempt((current) => current + 1),
  };
}
