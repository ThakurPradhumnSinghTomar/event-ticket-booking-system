import { describe, expect, it } from "vitest";

import { getApiErrorMessage, NETWORK_ERROR_MESSAGE } from "./api-error";
import {
  axiosErrorWithResponse,
  axiosNetworkError,
} from "../test/axios-error";

const FALLBACK = "Something went wrong.";

describe("getApiErrorMessage", () => {
  it("returns the backend message from an Axios error", () => {
    const error = axiosErrorWithResponse(409, {
      error: {
        code: "CONFLICT",
        message: "Email is already registered",
        details: [],
      },
    });

    expect(getApiErrorMessage(error, FALLBACK)).toBe(
      "Email is already registered",
    );
  });

  it("returns the field messages of a validation error", () => {
    const error = axiosErrorWithResponse(400, {
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          { field: "email", message: "Invalid email address" },
          {
            field: "password",
            message: "Password must be at least 8 characters",
          },
        ],
      },
    });

    expect(getApiErrorMessage(error, FALLBACK)).toBe(
      "Invalid email address. Password must be at least 8 characters",
    );
  });

  it.each([
    ["an HTML body", "<html>Bad gateway</html>"],
    ["an empty body", ""],
    ["a body without an error object", { message: "nope" }],
    ["a blank message", { error: { message: "  " } }],
    ["a non-string message", { error: { message: 42 } }],
  ])("returns the fallback for %s", (_label, data) => {
    const error = axiosErrorWithResponse(502, data);

    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK);
  });

  it("explains that the server is unreachable on a network failure", () => {
    expect(getApiErrorMessage(axiosNetworkError(), FALLBACK)).toBe(
      NETWORK_ERROR_MESSAGE,
    );
  });

  it("returns the message of an ordinary Error", () => {
    expect(getApiErrorMessage(new Error("Boom"), FALLBACK)).toBe("Boom");
  });

  it.each([null, undefined, "oops", 42, {}, new Error("")])(
    "returns the fallback for %o",
    (value) => {
      expect(getApiErrorMessage(value, FALLBACK)).toBe(FALLBACK);
    },
  );
});
