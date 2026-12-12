import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

import {
  EMPTY_FILTER_VALUES,
  FILTER_DEBOUNCE_MS,
  toEventFilters,
  useEventFilters,
} from "./use-event-filters";

const values = (changes: Partial<typeof EMPTY_FILTER_VALUES>) => ({
  ...EMPTY_FILTER_VALUES,
  ...changes,
});

describe("toEventFilters", () => {
  it("leaves out every empty or blank field", () => {
    expect(toEventFilters(values({ name: "  " }))).toEqual({
      filters: {},
      error: "",
    });
  });

  it("converts the form values to API filters", () => {
    const { filters } = toEventFilters(
      values({
        name: " rock ",
        venue: "Indore",
        category: "SPORTS",
        minPrice: "0",
        maxPrice: "500",
      }),
    );

    expect(filters).toEqual({
      name: "rock",
      venue: "Indore",
      category: "SPORTS",
      minPrice: 0,
      maxPrice: 500,
    });
  });

  it("covers whole local days for the date range", () => {
    const { filters } = toEventFilters(
      values({ startDate: "2027-06-01", endDate: "2027-06-01" }),
    );

    expect(filters).toEqual({
      startDate: new Date(2027, 5, 1, 0, 0, 0, 0).toISOString(),
      endDate: new Date(2027, 5, 1, 23, 59, 59, 999).toISOString(),
    });
  });

  it.each([
    [{ minPrice: "500", maxPrice: "100" }, /minimum price/i],
    [{ minPrice: "-1" }, /negative/i],
    [{ startDate: "2027-07-02", endDate: "2027-07-01" }, /start date/i],
  ])("rejects %o", (changes, message) => {
    expect(toEventFilters(values(changes)).error).toMatch(message);
  });
});

describe("toEventFilters with an impossible date", () => {
  // Some browsers let a user type a six-digit year into a date input.
  it.each(["startDate", "endDate"] as const)(
    "reports it instead of throwing for %s",
    (field) => {
      const result = toEventFilters(values({ [field]: "202700-06-01" }));

      expect(result.error).toMatch(/valid date/i);
      expect(result.filters).not.toHaveProperty(field);
    },
  );
});

describe("useEventFilters", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const wait = (ms = FILTER_DEBOUNCE_MS) =>
    act(() => vi.advanceTimersByTime(ms));

  it("applies changes only after the user pauses", () => {
    const { result } = renderHook(useEventFilters);
    const initial = result.current.filters;

    act(() => result.current.setValue("name", "ro"));
    wait(FILTER_DEBOUNCE_MS - 1);
    act(() => result.current.setValue("name", "rock"));
    wait(FILTER_DEBOUNCE_MS - 1);
    expect(result.current.filters).toBe(initial);

    wait(1);
    expect(result.current.filters).toEqual({ name: "rock" });
  });

  it("keeps the same filters object when nothing meaningful changes", () => {
    const { result } = renderHook(useEventFilters);
    const initial = result.current.filters;

    act(() => result.current.setValue("name", "   "));
    wait();

    expect(result.current.filters).toBe(initial);
  });

  it("keeps the last valid filters while the input is invalid", () => {
    const { result } = renderHook(useEventFilters);
    act(() => result.current.setValue("minPrice", "500"));
    wait();

    act(() => result.current.setValue("maxPrice", "100"));
    wait();

    expect(result.current.error).toMatch(/minimum price/i);
    expect(result.current.filters).toEqual({ minPrice: 500 });
  });

  it("clears every field on reset", () => {
    const { result } = renderHook(useEventFilters);
    act(() => result.current.setValue("venue", "Indore"));
    wait();

    act(() => result.current.reset());
    wait();

    expect(result.current.values).toEqual(EMPTY_FILTER_VALUES);
    expect(result.current.filters).toEqual({});
  });
});
