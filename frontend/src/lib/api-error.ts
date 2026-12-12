import { isAxiosError } from "axios";

export const NETWORK_ERROR_MESSAGE =
  "Unable to reach the server. Check your connection and try again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * Reads the message from the backend error shape:
 * `{ error: { code, message, details: [{ field, message }] } }`
 */
function getBackendMessage(data: unknown): string | undefined {
  if (!isRecord(data) || !isRecord(data.error)) {
    return undefined;
  }

  const { code, message, details } = data.error;

  // "Validation failed" alone does not tell the user what to fix.
  if (code === "VALIDATION_ERROR" && Array.isArray(details)) {
    const fieldMessages = details
      .map((detail: unknown) =>
        isRecord(detail) ? detail.message : undefined,
      )
      .filter(isNonBlankString);

    if (fieldMessages.length > 0) {
      return fieldMessages.join(". ");
    }
  }

  return isNonBlankString(message) ? message : undefined;
}

/** Turns any thrown value into a message that is safe to show to a user. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return NETWORK_ERROR_MESSAGE;
    }

    return getBackendMessage(error.response.data) ?? fallback;
  }

  if (error instanceof Error && isNonBlankString(error.message)) {
    return error.message;
  }

  return fallback;
}

/**
 * The backend's machine-readable error code, such as `INSUFFICIENT_SEATS`.
 * Undefined when the error did not come from a backend response.
 */
export function getApiErrorCode(error: unknown): string | undefined {
  if (
    isAxiosError(error) &&
    isRecord(error.response?.data) &&
    isRecord(error.response.data.error) &&
    typeof error.response.data.error.code === "string"
  ) {
    return error.response.data.error.code;
  }

  return undefined;
}
