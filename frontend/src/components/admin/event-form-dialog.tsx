import { useId, useState, type ReactNode } from "react";

import Modal from "../ui/modal";
import { useToast } from "../../context/use-toast";
import { useApiAction } from "../../hooks/use-api-action";
import { formatCategory } from "../../lib/format";
import {
  createEvent,
  EVENT_CATEGORIES,
  updateEvent,
  type EventCategory,
  type EventInput,
  type EventSummary,
} from "../../services/event.service";

interface EventFormDialogProps {
  /** The event to edit. Omit it to create a new one. */
  event?: EventSummary;
  onClose: () => void;
  /** Asks the page to reload events after the event was saved. */
  onRefresh: () => void;
}

type FieldName = "code" | "name" | "venue" | "startsAt" | "price" | "seats";
type FieldErrors = Partial<Record<FieldName, string>>;

const fieldClass =
  "mt-2 h-11 w-full rounded-lg border border-border bg-surface px-3";

interface FieldProps {
  label: string;
  error?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

/** A labelled control with its error message tied to it for screen readers. */
function Field({ label, error, children }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Formats an ISO instant as the local `YYYY-MM-DDTHH:mm` a datetime-local input takes. */
function toDateTimeLocalValue(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function isWholeNumber(value: string) {
  return value.trim() !== "" && Number.isInteger(Number(value));
}

export default function EventFormDialog({
  event,
  onClose,
  onRefresh,
}: EventFormDialogProps) {
  const [code, setCode] = useState(event?.code ?? "");
  const [name, setName] = useState(event?.name ?? "");
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [category, setCategory] = useState<EventCategory>(
    event?.category ?? EVENT_CATEGORIES[0],
  );
  const [startsAt, setStartsAt] = useState(
    event ? toDateTimeLocalValue(event.startsAt) : "",
  );
  const [price, setPrice] = useState(event?.price ?? "");
  const [seats, setSeats] = useState(event ? String(event.seatsAvailable) : "");
  const [errors, setErrors] = useState<FieldErrors>({});
  // Backend messages that do not belong to a single field.
  const [formError, setFormError] = useState("");
  const { notify } = useToast();
  const { run, isRunning } = useApiAction(
    (input: EventInput) =>
      event ? updateEvent(event.id, input) : createEvent(input),
    "Unable to save this event.",
  );

  /** Updates a field and drops its message, so it never outlives the fix. */
  function edit(field: FieldName, setValue: (value: string) => void) {
    return (value: string) => {
      setValue(value);
      setErrors((current) => ({ ...current, [field]: undefined }));
    };
  }

  function validate(): FieldErrors {
    const found: FieldErrors = {};
    const priceNumber = Number(price);

    if (code.trim() === "") found.code = "Enter an event code.";
    if (name.trim() === "") found.name = "Enter an event name.";
    if (venue.trim() === "") found.venue = "Enter a venue.";
    if (Number.isNaN(new Date(startsAt).getTime())) {
      found.startsAt = "Choose a date and time.";
    }
    if (
      price.trim() === "" ||
      !Number.isFinite(priceNumber) ||
      priceNumber < 0
    ) {
      found.price = "Enter a price of 0 or more.";
    }
    if (!isWholeNumber(seats) || Number(seats) < 0) {
      found.seats = "Enter a whole number of seats, 0 or more.";
    }

    return found;
  }

  async function submit() {
    const found = validate();

    setErrors(found);
    setFormError("");

    if (Object.values(found).some(Boolean)) {
      return;
    }

    const input: EventInput = {
      code: code.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category,
      // A datetime-local value has no zone, so it is read as local time.
      startsAt: new Date(startsAt).toISOString(),
      price: Number(price),
      seatsAvailable: Number(seats),
    };
    const outcome = await run(input);

    if (outcome.ok) {
      notify(event ? "Event updated." : "Event created.");
      onClose();
      onRefresh();
    } else if (outcome.code === "DUPLICATE_EVENT_CODE") {
      setErrors({ code: outcome.message });
    } else if (outcome.message) {
      setFormError(outcome.message);

      // The event may have been removed while the form was open.
      if (outcome.code === "EVENT_NOT_FOUND") {
        onRefresh();
      }
    }
  }

  return (
    <Modal
      title={event ? "Edit event" : "Create event"}
      onClose={onClose}
      canClose={!isRunning}
    >
      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={isRunning} className="space-y-4">
          <Field label="Event code" error={errors.code}>
            {(props) => (
              <input
                {...props}
                autoFocus
                value={code}
                onChange={(e) => edit("code", setCode)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
          <Field label="Event name" error={errors.name}>
            {(props) => (
              <input
                {...props}
                value={name}
                onChange={(e) => edit("name", setName)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
          <Field label="Venue" error={errors.venue}>
            {(props) => (
              <input
                {...props}
                value={venue}
                onChange={(e) => edit("venue", setVenue)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
          <Field label="Category">
            {(props) => (
              <select
                {...props}
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className={fieldClass}
              >
                {EVENT_CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {formatCategory(option)}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Date and time" error={errors.startsAt}>
            {(props) => (
              <input
                {...props}
                type="datetime-local"
                value={startsAt}
                onChange={(e) => edit("startsAt", setStartsAt)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
          <Field label="Ticket price (₹)" error={errors.price}>
            {(props) => (
              <input
                {...props}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={price}
                onChange={(e) => edit("price", setPrice)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
          <Field label="Seats available" error={errors.seats}>
            {(props) => (
              <input
                {...props}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={seats}
                onChange={(e) => edit("seats", setSeats)(e.target.value)}
                className={fieldClass}
              />
            )}
          </Field>
        </fieldset>

        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-danger px-3 py-2 text-sm text-danger"
          >
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isRunning}
            onClick={onClose}
            className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={isRunning}
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent"
          >
            {isRunning
              ? event
                ? "Saving..."
                : "Creating..."
              : event
                ? "Save changes"
                : "Create event"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
