import {
  EMPTY_FILTER_VALUES,
  type EventFilterValues,
  type useEventFilters,
} from "../../hooks/use-event-filters";
import { formatCategory } from "../../lib/format";
import { EVENT_CATEGORIES } from "../../services/event.service";

type EventFiltersProps = Pick<
  ReturnType<typeof useEventFilters>,
  "values" | "error" | "setValue" | "reset"
>;

const controlClass =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-accent";
const labelClass = "mb-1.5 block text-sm font-medium";

type TextField = Exclude<keyof EventFilterValues, "category">;

const INPUTS: { field: TextField; label: string; type: string }[] = [
  { field: "venue", label: "Venue", type: "text" },
  { field: "startDate", label: "From date", type: "date" },
  { field: "endDate", label: "To date", type: "date" },
  { field: "minPrice", label: "Min price (₹)", type: "number" },
  { field: "maxPrice", label: "Max price (₹)", type: "number" },
];

export default function EventFilters({
  values,
  error,
  setValue,
  reset,
}: EventFiltersProps) {
  const isDirty = Object.entries(EMPTY_FILTER_VALUES).some(
    ([field, empty]) => values[field as keyof EventFilterValues] !== empty,
  );

  return (
    <form
      role="search"
      aria-label="Filter events"
      onSubmit={(event) => event.preventDefault()}
      className="mb-8 rounded-2xl border border-border bg-surface p-5"
    >
      <label htmlFor="filter-name" className={labelClass}>
        Search by name
      </label>
      <input
        id="filter-name"
        type="search"
        value={values.name}
        onChange={(event) => setValue("name", event.target.value)}
        placeholder="Rock festival"
        className={controlClass}
      />

      <div className="mt-4 grid grid-cols-2 gap-3 *:min-w-0 sm:gap-4 lg:grid-cols-6">
        <div>
          <label htmlFor="filter-category" className={labelClass}>
            Category
          </label>
          <select
            id="filter-category"
            value={values.category}
            onChange={(event) =>
              setValue(
                "category",
                EVENT_CATEGORIES.find(
                  (category) => category === event.target.value,
                ) ?? "",
              )
            }
            className={controlClass}
          >
            <option value="">All</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategory(category)}
              </option>
            ))}
          </select>
        </div>

        {INPUTS.map(({ field, label, type }) => (
          <div
            key={field}
            className={type === "date" ? "col-span-2 sm:col-span-1" : undefined}
          >
            <label htmlFor={`filter-${field}`} className={labelClass}>
              {label}
            </label>
            <input
              id={`filter-${field}`}
              type={type}
              min={type === "number" ? 0 : undefined}
              value={values[field]}
              onChange={(event) => setValue(field, event.target.value)}
              className={controlClass}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={reset}
          disabled={!isDirty}
          className="text-sm font-semibold text-accent hover:text-accent-hover disabled:opacity-40"
        >
          Clear filters
        </button>
      </div>
    </form>
  );
}
