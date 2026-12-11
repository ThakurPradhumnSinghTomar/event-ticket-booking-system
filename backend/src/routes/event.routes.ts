
import { Router } from "express";
import {
  createEvent,
  listUpcomingEvents,
  searchEventsController,
  updateEventController,
  deleteEventController
} from "../controllers/event.controller";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require-admin";
import { validate } from "../middleware/validate";
import { createEventSchema} from "../schemas/event.schema";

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

export default router;
