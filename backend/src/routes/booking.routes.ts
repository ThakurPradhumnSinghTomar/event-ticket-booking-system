
import { Router } from "express";
import { getMyBookingsController } from "../controllers/booking.controller";
import { authenticate } from "../middleware/authenticate";

const router = Router();

router.get("/me", authenticate, getMyBookingsController);

export default router;
