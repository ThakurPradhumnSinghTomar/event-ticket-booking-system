import type { EventSummary } from "../services/event.service";

export function makeEvent(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: "event-1",
    code: "EVT-ROCK",
    name: "Rock Music Festival",
    venue: "Indore Stadium",
    category: "CONCERT",
    startsAt: "2027-06-15T13:00:00.000Z",
    price: "499",
    seatsAvailable: 100,
    status: "ACTIVE",
    ...overrides,
  };
}
