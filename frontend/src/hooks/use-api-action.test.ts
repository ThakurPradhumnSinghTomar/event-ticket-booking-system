import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { useApiAction } from "./use-api-action";
import { axiosErrorWithResponse } from "../test/axios-error";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useApiAction", () => {
  it("runs the action with its arguments and returns the data", async () => {
    const action = vi.fn().mockResolvedValue("done");
    const { result } = renderHook(() => useApiAction(action, "Failed."));

    let outcome;
    await act(async () => {
      outcome = await result.current.run("a", 2);
    });

    expect(action).toHaveBeenCalledWith("a", 2);
    expect(outcome).toEqual({ ok: true, data: "done" });
    expect(result.current.error).toBe("");
  });

  it("reports that it is running until the action settles", async () => {
    const pending = deferred<string>();
    const { result } = renderHook(() =>
      useApiAction(() => pending.promise, "Failed."),
    );

    expect(result.current.isRunning).toBe(false);
    act(() => void result.current.run());
    expect(result.current.isRunning).toBe(true);

    await act(async () => pending.resolve("done"));

    expect(result.current.isRunning).toBe(false);
  });

  it("keeps the backend message and code when the action fails", async () => {
    const action = vi.fn().mockRejectedValue(
      axiosErrorWithResponse(400, {
        error: { code: "INSUFFICIENT_SEATS", message: "Not enough seats" },
      }),
    );
    const { result } = renderHook(() => useApiAction(action, "Failed."));

    let outcome;
    await act(async () => {
      outcome = await result.current.run();
    });

    expect(outcome).toEqual({
      ok: false,
      code: "INSUFFICIENT_SEATS",
      message: "Not enough seats",
    });
    expect(result.current.error).toBe("Not enough seats");
    expect(result.current.isRunning).toBe(false);
  });

  it("uses the fallback message when the error has no backend message", async () => {
    const action = vi.fn().mockRejectedValue(axiosErrorWithResponse(500, {}));
    const { result } = renderHook(() => useApiAction(action, "Failed."));

    await act(async () => {
      await result.current.run();
    });

    await waitFor(() => expect(result.current.error).toBe("Failed."));
  });

  it("clears the previous error when it runs again", async () => {
    const action = vi
      .fn()
      .mockRejectedValueOnce(new Error("first failure"))
      .mockResolvedValueOnce("ok");
    const { result } = renderHook(() => useApiAction(action, "Failed."));

    await act(async () => {
      await result.current.run();
    });
    expect(result.current.error).toBe("first failure");

    await act(async () => {
      await result.current.run();
    });
    expect(result.current.error).toBe("");
  });

  it("ignores a second call while one is already running", async () => {
    const pending = deferred<string>();
    const action = vi.fn(() => pending.promise);
    const { result } = renderHook(() => useApiAction(action, "Failed."));

    let first!: Promise<unknown>;
    let second: unknown;
    await act(async () => {
      first = result.current.run();
      second = await result.current.run();
    });

    expect(action).toHaveBeenCalledOnce();
    expect(second).toEqual({ ok: false, code: undefined, message: "" });

    await act(async () => {
      pending.resolve("done");
      await first;
    });
  });
});
