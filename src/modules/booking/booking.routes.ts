import { Router } from "express";

import { BookingController } from "./booking.controller";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

// All booking routes require authentication
router.post(
  "/",
  authenticate,
  BookingController.createBooking
);

router.get(
  "/",
  authenticate,
  BookingController.getUserBookings
);

router.patch(
  "/:id/cancel",
  authenticate,
  BookingController.cancelBooking
);

export const BookingRoutes = router;