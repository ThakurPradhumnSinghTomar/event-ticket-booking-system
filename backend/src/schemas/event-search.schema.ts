
import { z } from "zod";

export const eventSearchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z
      .enum(["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"])
      .optional(),
    startDate: z.iso.datetime().optional(),
    endDate: z.iso.datetime().optional(),
    minPrice: z.coerce.number().finite().nonnegative().optional(),
    maxPrice: z.coerce.number().finite().nonnegative().optional(),
  })
  .refine(
    (filters) =>
      !filters.startDate ||
      !filters.endDate ||
      new Date(filters.startDate) <= new Date(filters.endDate),
    {
      message: "startDate must be before or equal to endDate",
      path: ["endDate"],
    },
  )
  .refine(
    (filters) =>
      filters.minPrice === undefined ||
      filters.maxPrice === undefined ||
      filters.minPrice <= filters.maxPrice,
    {
      message: "minPrice must be less than or equal to maxPrice",
      path: ["maxPrice"],
    },
  );

export type EventSearchInput = z.infer<typeof eventSearchSchema>;
