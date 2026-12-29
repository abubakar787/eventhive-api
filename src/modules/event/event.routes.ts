import { Router } from "express";

import { EventController } from "./event.controller";

import {
  authenticate,
  authorize,
} from "../../middleware/auth.middleware";

const router = Router();

// Public routes
router.get("/", EventController.getAllEvents);
router.get("/:id", EventController.getSingleEvent);

// Organizer-only creation
router.post(
  "/",
  authenticate,
  authorize("organizer"),
  EventController.createEvent
);

// Protected owner-only operations
router.patch(
  "/:id",
  authenticate,
  EventController.updateEvent
);

router.delete(
  "/:id",
  authenticate,
  EventController.deleteEvent
);

export const EventRoutes = router;