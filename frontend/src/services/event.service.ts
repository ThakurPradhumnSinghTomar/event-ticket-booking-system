import api from "../lib/api";

export const EVENT_CATEGORIES = [
  "CONCERT",
  "CONFERENCE",
  "SPORTS",
  "THEATRE",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO 8601, UTC. */
  startsAt: string;
  /** A database decimal, which the API serializes as a string. */
  price: string;
  seatsAvailable: number;
  status: "ACTIVE" | "CANCELLED";
}

/** Omit a filter to leave it unset; the API rejects some empty values. */
export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

interface EventsResponse {
  events: EventSummary[];
}

export async function listEvents(): Promise<EventSummary[]> {
  const response = await api.get<EventsResponse>("/events");

  return response.data.events;
}

export async function searchEvents(
  filters: EventFilters,
): Promise<EventSummary[]> {
  const response = await api.get<EventsResponse>("/events/search", {
    params: filters,
  });

  return response.data.events;
}

/** The fields an admin sets when creating or editing an event. */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO 8601, UTC. */
  startsAt: string;
  /** Sent as a number; the API returns it as a decimal string. */
  price: number;
  seatsAvailable: number;
}

interface EventResponse {
  event: EventSummary;
}

/** Admin only. Rejects a duplicate code with `DUPLICATE_EVENT_CODE`. */
export async function createEvent(input: EventInput): Promise<EventSummary> {
  const response = await api.post<EventResponse>("/events", input);

  return response.data.event;
}

/** Admin only. The API expects every field, as when creating. */
export async function updateEvent(
  eventId: string,
  input: EventInput,
): Promise<EventSummary> {
  const response = await api.put<EventResponse>(`/events/${eventId}`, input);

  return response.data.event;
}

/** Admin only. Cancels the event; the API never deletes the row. */
export async function cancelEvent(eventId: string): Promise<EventSummary> {
  const response = await api.delete<EventResponse>(`/events/${eventId}`);

  return response.data.event;
}

/** Admin only. Adds `seats` (a whole number of at least 1) to an event. */
export async function addSeats(
  eventId: string,
  seats: number,
): Promise<EventSummary> {
  const response = await api.post<EventResponse>(
    `/events/${eventId}/add-seats`,
    { seats },
  );

  return response.data.event;
}
