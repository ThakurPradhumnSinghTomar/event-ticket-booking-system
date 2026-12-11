
import { z } from "zod";

export const createEventSchema = z.object({
  code: z.string().trim().min(1, "Event code is required"),
  name: z.string().trim().min(1, "Event name is required"),
  venue: z.string().trim().min(1, "Venue is required"),

  category: z.enum([
    "CONCERT",
    "CONFERENCE",
    "SPORTS",
    "THEATRE",
  ]),

  startsAt: z.iso.datetime().transform((value) => new Date(value)),

  price: z.number().finite().nonnegative(),

  seatsAvailable: z.number().int().nonnegative(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
