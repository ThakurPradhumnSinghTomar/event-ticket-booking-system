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
