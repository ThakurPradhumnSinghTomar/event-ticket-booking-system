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
  const [refreshCount, setRefreshCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let isStale = false;
    const hasFilters = Object.keys(filters).length > 0;

    (hasFilters ? searchEvents(filters) : listEvents()).then(
      (events) => {
        if (!isStale) {
          setResult({ filters, attempt, events, error: "" });
        }
      },
      (error: unknown) => {
        if (isStale) {
          return;
        }

        const message = getApiErrorMessage(error, "Unable to load events.");

        // A failed refresh of events already on screen keeps them; only a
        // failed first load for these filters shows an error.
        setResult((previous) =>
          previous?.filters === filters &&
          previous.attempt === attempt &&
          previous.error === ""
            ? previous
            : { filters, attempt, events: [], error: message },
        );
      },
    );

    return () => {
      isStale = true;
    };
  }, [filters, attempt, refreshCount]);

  // Loading until the stored result belongs to the current request.
  const isLoading =
    result?.filters !== filters || result.attempt !== attempt;

  return {
    events: isLoading ? [] : result.events,
    error: isLoading ? "" : result.error,
    isLoading,
    retry: () => setAttempt((current) => current + 1),
    /** Fetches again but keeps showing the current events until it lands. */
    refresh: () => setRefreshCount((current) => current + 1),
  };
}
