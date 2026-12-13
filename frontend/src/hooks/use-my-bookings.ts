import { useEffect, useState } from "react";

import { getApiErrorMessage } from "../lib/api-error";
import {
  listMyBookings,
  type BookingWithEvent,
} from "../services/booking.service";

interface Result {
  attempt: number;
  bookings: BookingWithEvent[];
  error: string;
}

/** Loads the signed-in user's bookings, newest first. */
export function useMyBookings() {
  const [attempt, setAttempt] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    // A newer request, or unmounting, makes this response outdated.
    let isStale = false;

    listMyBookings().then(
      (bookings) => {
        if (!isStale) {
          setResult({ attempt, bookings, error: "" });
        }
      },
      (error: unknown) => {
        if (isStale) {
          return;
        }

        const message = getApiErrorMessage(
          error,
          "Unable to load your bookings.",
        );

        // A failed refresh of bookings already on screen keeps them.
        setResult((previous) =>
          previous?.attempt === attempt && previous.error === ""
            ? previous
            : { attempt, bookings: [], error: message },
        );
      },
    );

    return () => {
      isStale = true;
    };
  }, [attempt, refreshCount]);

  const isLoading = result?.attempt !== attempt;

  return {
    bookings: isLoading ? [] : result.bookings,
    error: isLoading ? "" : result.error,
    isLoading,
    retry: () => setAttempt((current) => current + 1),
    /** Fetches again but keeps showing the current bookings until it lands. */
    refresh: () => setRefreshCount((current) => current + 1),
  };
}
