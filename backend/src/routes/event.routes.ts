
import { Router } from "express";
import {
  createEvent,
  listUpcomingEvents,
  searchEventsController,
  updateEventController,
  deleteEventController,
  addSeatsController
} from "../controllers/event.controller";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require-admin";
import { validate } from "../middleware/validate";
import { createEventSchema} from "../schemas/event.schema";
import { createBookingController } from "../controllers/booking.controller";
import { createBookingSchema } from "../schemas/booking.schema";
import { addSeatsSchema } from "../schemas/add-seats.schema";
const router = Router();

router.post(
  "/",
  authenticate,
  requireAdmin,
  validate(createEventSchema),
  createEvent,
);

router.get("/", authenticate, listUpcomingEvents);
router.get("/search", authenticate, searchEventsController);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate(createEventSchema),
  updateEventController,
);


router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  deleteEventController,
);

router.post(
  "/:id/book",
  authenticate,
  validate(createBookingSchema),
  createBookingController,
);

router.post(
  "/:id/add-seats",
  authenticate,
  requireAdmin,
  validate(addSeatsSchema),
  addSeatsController,
);

export default router;
