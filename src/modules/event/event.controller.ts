import type { Request, Response } from "express";

import AppError from "../../errors/AppError";
import { EventService } from "./event.service";
import { EventValidation } from "./event.validation";

// Create event
const createEvent = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const payload = EventValidation.validateCreate(
    req.body
  );

  const event = await EventService.createEvent(
    payload,
    req.user.id
  );

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

// Get all events
const getAllEvents = async (
  req: Request,
  res: Response
): Promise<void> => {
  const search = EventValidation.validateSearch(
    req.query.search
  );

  const events = await EventService.getAllEvents(
    search
  );

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

// Get single event
const getSingleEvent = async (
  req: Request,
  res: Response
): Promise<void> => {
  const id = EventValidation.validateId(
    req.params.id
  );

  const event = await EventService.getSingleEvent(id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

// Update event
const updateEvent = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const id = EventValidation.validateId(
    req.params.id
  );

  const payload = EventValidation.validateUpdate(
    req.body
  );

  const event = await EventService.updateEvent(
    id,
    payload,
    req.user
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

// Delete event
const deleteEvent = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const id = EventValidation.validateId(
    req.params.id
  );

  await EventService.deleteEvent(id, req.user);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const EventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};