import { useEffect, useState } from "react";

import type {
  EventCategory,
  EventFilters,
} from "../services/event.service";

export const FILTER_DEBOUNCE_MS = 300;

/** What the form holds; inputs work with strings. */
export interface EventFilterValues {
  name: string;
  venue: string;
  category: EventCategory | "";
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTER_VALUES: EventFilterValues = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

function isRealDate(date: string) {
  return !Number.isNaN(new Date(`${date}T00:00:00`).getTime());
}

function validate({ minPrice, maxPrice, startDate, endDate }: EventFilterValues) {
  if ([startDate, endDate].some((date) => date && !isRealDate(date))) {
    return "Enter a valid date.";
  }

  if (Number(minPrice) < 0 || Number(maxPrice) < 0) {
    return "Prices cannot be negative.";
  }

  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    return "Minimum price cannot be higher than maximum price.";
  }

  // YYYY-MM-DD strings sort in date order.
  if (startDate && endDate && startDate > endDate) {
    return "The start date must be on or before the end date.";
  }

  return "";
}

/** A date input's value has no time zone, so it means the viewer's local day. */
function localDayBoundary(date: string, time: string) {
  return new Date(`${date}T${time}`).toISOString();
}

export function toEventFilters(values: EventFilterValues): {
  filters: EventFilters;
  error: string;
} {
  const name = values.name.trim();
  const venue = values.venue.trim();
  const { category, startDate, endDate, minPrice, maxPrice } = values;

  return {
    error: validate(values),
    filters: {
      ...(name && { name }),
      ...(venue && { venue }),
      ...(category && { category }),
      ...(startDate &&
        isRealDate(startDate) && {
        startDate: localDayBoundary(startDate, "00:00:00.000"),
      }),
      ...(endDate &&
        isRealDate(endDate) && {
          endDate: localDayBoundary(endDate, "23:59:59.999"),
        }),
      ...(minPrice && { minPrice: Number(minPrice) }),
      ...(maxPrice && { maxPrice: Number(maxPrice) }),
    },
  };
}

export function useEventFilters() {
  const [values, setValues] = useState(EMPTY_FILTER_VALUES);
  const [filters, setFilters] = useState<EventFilters>({});

  const next = toEventFilters(values);
  const nextKey = JSON.stringify(next.filters);

  useEffect(() => {
    if (next.error) {
      return;
    }

    const timer = setTimeout(() => {
      setFilters((current) => {
        if (JSON.stringify(current) === nextKey) {
          return current;
        }

        const applied: EventFilters = JSON.parse(nextKey);
        return applied;
      });
    }, FILTER_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [nextKey, next.error]);

  return {
    values,
    filters,
    error: next.error,
    setValue: <Field extends keyof EventFilterValues>(
      field: Field,
      value: EventFilterValues[Field],
    ) => setValues((current) => ({ ...current, [field]: value })),
    reset: () => setValues(EMPTY_FILTER_VALUES),
  };
}
