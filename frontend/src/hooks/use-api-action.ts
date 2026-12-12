import { useRef, useState } from "react";

import { getApiErrorCode, getApiErrorMessage } from "../lib/api-error";

export type ActionOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; code: string | undefined; message: string };

/**
 * Runs one API call on demand and tracks whether it is running and what
 * went wrong. `run` never throws; it resolves with the outcome. A call made
 * while another is running is ignored and resolves with an empty failure.
 */
export function useApiAction<Args extends unknown[], T>(
  action: (...args: Args) => Promise<T>,
  fallbackMessage: string,
) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState("");
  // State updates are asynchronous, so a quick double click could pass an
  // `isRunning` check twice. The ref closes that gap.
  const inFlight = useRef(false);

  async function run(...args: Args): Promise<ActionOutcome<T>> {
    if (inFlight.current) {
      return { ok: false, code: undefined, message: "" };
    }

    inFlight.current = true;
    setIsRunning(true);
    setError("");

    try {
      const data = await action(...args);

      return { ok: true, data };
    } catch (caught) {
      const message = getApiErrorMessage(caught, fallbackMessage);

      setError(message);

      return { ok: false, code: getApiErrorCode(caught), message };
    } finally {
      inFlight.current = false;
      setIsRunning(false);
    }
  }

  return { run, isRunning, error };
}
