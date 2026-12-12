import { useState } from "react";

import { getApiErrorCode, getApiErrorMessage } from "../lib/api-error";

export type ActionOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; code: string | undefined; message: string };

/**
 * Runs one API call on demand and tracks whether it is running and what
 * went wrong. `run` never throws; it resolves with the outcome.
 */
export function useApiAction<Args extends unknown[], T>(
  action: (...args: Args) => Promise<T>,
  fallbackMessage: string,
) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState("");

  async function run(...args: Args): Promise<ActionOutcome<T>> {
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
      setIsRunning(false);
    }
  }

  return { run, isRunning, error };
}
