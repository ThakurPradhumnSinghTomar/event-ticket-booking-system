import { useState } from "react";

import Modal from "../ui/modal";
import { useApiAction } from "../../hooks/use-api-action";
import { formatCategory } from "../../lib/format";
import {
  createEvent,
  EVENT_CATEGORIES,
  type EventCategory,
  type EventInput,
} from "../../services/event.service";

interface EventFormDialogProps {
  onClose: () => void;
  /** Asks the page to reload events after the event was saved. */
  onRefresh: () => void;
}

const fieldClass =
  "mt-2 h-11 w-full rounded-lg border border-border bg-surface px-3";

export default function EventFormDialog({
  onClose,
  onRefresh,
}: EventFormDialogProps) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState<EventCategory>(EVENT_CATEGORIES[0]);
  const [startsAt, setStartsAt] = useState("");
  const [price, setPrice] = useState("");
  const [seats, setSeats] = useState("");
  const { run } = useApiAction(createEvent, "Unable to save this event.");

  async function submit() {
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
      onClose();
      onRefresh();
    }
  }

  return (
    <Modal title="Create event" onClose={onClose}>
      <form
        className="mt-4 space-y-4"
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          void submit();
        }}
      >
        <div>
          <label htmlFor="event-code" className="block text-sm font-medium">
            Event code
          </label>
          <input
            id="event-code"
            autoFocus
            value={code}
            onChange={(changeEvent) => setCode(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="event-name" className="block text-sm font-medium">
            Event name
          </label>
          <input
            id="event-name"
            value={name}
            onChange={(changeEvent) => setName(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="event-venue" className="block text-sm font-medium">
            Venue
          </label>
          <input
            id="event-venue"
            value={venue}
            onChange={(changeEvent) => setVenue(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="event-category" className="block text-sm font-medium">
            Category
          </label>
          <select
            id="event-category"
            value={category}
            onChange={(changeEvent) =>
              setCategory(changeEvent.target.value as EventCategory)
            }
            className={fieldClass}
          >
            {EVENT_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {formatCategory(option)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="event-starts-at" className="block text-sm font-medium">
            Date and time
          </label>
          <input
            id="event-starts-at"
            type="datetime-local"
            value={startsAt}
            onChange={(changeEvent) => setStartsAt(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="event-price" className="block text-sm font-medium">
            Ticket price (₹)
          </label>
          <input
            id="event-price"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={price}
            onChange={(changeEvent) => setPrice(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="event-seats" className="block text-sm font-medium">
            Seats available
          </label>
          <input
            id="event-seats"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={seats}
            onChange={(changeEvent) => setSeats(changeEvent.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover"
          >
            Close
          </button>
          <button
            type="submit"
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            Create event
          </button>
        </div>
      </form>
    </Modal>
  );
}
