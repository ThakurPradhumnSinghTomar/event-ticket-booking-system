import type { RequestHandler } from "express";
import { createEvent as createEventService } from "../services/event.service";
import { getUpcomingEvents } from "../services/event.service";
import { eventSearchSchema } from "../schemas/event-search.schema";
import type { Request, Response, NextFunction } from "express";
import {
  searchUpcomingEvents,
  updateEventDetails,
  deleteEvent,
} from "../services/event.service";
import { AppError } from "../errors/app-error";
import { addSeatsToEvent } from "../services/add-seats.service";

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

export const listUpcomingEvents: RequestHandler = async (_req, res, next) => {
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
  next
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
          }))
        )
      );
    }

    const events = await searchUpcomingEvents(result.data);

    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};

export const updateEventController: RequestHandler = async (req, res, next) => {
  try {
    const eventId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!eventId) {
      return next(
        new AppError(400, "INVALID_EVENT_ID", "Event ID is required")
      );
    }

    const event = await updateEventDetails(eventId, req.body);

    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};

export const deleteEventController: RequestHandler = async (req, res, next) => {
  try {
    const eventId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!eventId) {
      return next(
        new AppError(400, "INVALID_EVENT_ID", "Event ID is required")
      );
    }

    const event = await deleteEvent(eventId);

    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};

export async function addSeatsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const eventId = req.params.id;

    if (typeof eventId !== "string") {
      throw new AppError(400, "INVALID_REQUEST", "Invalid event ID");
    }

    const { seats } = req.body;

    const event = await addSeatsToEvent(eventId, seats);

    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}
