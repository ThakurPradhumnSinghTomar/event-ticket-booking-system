
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error";
import { bookEvent } from "../services/booking.service";
import { getMyBookings } from "../services/booking-query.service";

export async function createBookingController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const eventId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!eventId) {
      throw new AppError(400, "INVALID_EVENT_ID", "Event ID is required");
    }

    const booking = await bookEvent(
      req.user.id,
      eventId,
      req.body.tickets,
    );

    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}


export async function getMyBookingsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const bookings = await getMyBookings(req.user.id);

    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
}

