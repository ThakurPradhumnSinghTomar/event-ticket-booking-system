import { z } from "zod";

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});