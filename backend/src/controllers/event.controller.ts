
import type { RequestHandler } from "express";
import { createEvent as createEventService } from "../services/event.service";
import { getUpcomingEvents } from "../services/event.service";
import { eventSearchSchema } from "../schemas/event-search.schema";
import { searchUpcomingEvents } from "../services/event.service";
import { AppError } from "../errors/app-error";

export const createEvent: RequestHandler = async (req, res, next) => {
  try {
    const event = await createEventService(req.body);

    res.status(201).json({
      event,
    });
  } catch (error) {
    next(error);
  }
};


export const listUpcomingEvents: RequestHandler = async (
  _req,
  res,
  next,
) => {
  try {
    const events = await getUpcomingEvents();
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};


export const searchEventsController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const result = eventSearchSchema.safeParse(req.query);

    if (!result.success) {
      return next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Invalid search filters",
          result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        ),
      );
    }

    const events = await searchUpcomingEvents(result.data);

    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};