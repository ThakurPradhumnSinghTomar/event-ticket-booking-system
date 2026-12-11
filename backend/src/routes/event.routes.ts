
import { Router } from "express";
import {
  createEvent,
  listUpcomingEvents,
} from "../controllers/event.controller";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/require-admin";
import { validate } from "../middleware/validate";
import { createEventSchema } from "../schemas/event.schema";

const router = Router();

router.post(
  "/",
  authenticate,
  requireAdmin,
  validate(createEventSchema),
  createEvent,
);

router.get("/", authenticate, listUpcomingEvents);

export default router;
