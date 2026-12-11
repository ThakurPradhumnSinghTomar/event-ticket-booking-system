
import { Router } from "express";
import { getMyBookingsController } from "../controllers/booking.controller";
import { authenticate } from "../middleware/authenticate";
import { cancelBookingController } from "../controllers/booking.controller";

const router = Router();

router.get("/me", authenticate, getMyBookingsController);
router.post("/:id/cancel", authenticate, cancelBookingController);

export default router;
