import type { Request, Response } from "express";

import AppError from "../../errors/AppError";
import { BookingService } from "./booking.service";
import { BookingValidation } from "./booking.validation";

// Book tickets
const createBooking = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const payload = BookingValidation.validateCreate(
    req.body
  );

  const booking = await BookingService.createBooking(
    payload,
    req.user
  );

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

// Get booking history
const getUserBookings = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const bookings = await BookingService.getUserBookings(
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

// Cancel booking
const cancelBooking = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const id = BookingValidation.validateId(
    req.params.id
  );

  const booking = await BookingService.cancelBooking(
    id,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const BookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};