
import type { RequestHandler } from "express";
import { createEvent as createEventService } from "../services/event.service";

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
