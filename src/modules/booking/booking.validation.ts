import AppError from "../../errors/AppError";
import type { ICreateBooking } from "./booking.interface";

const validationError = (
  field: string,
  message: string
): never => {
  throw new AppError(400, "Validation Error", [
    { field, message },
  ]);
};

const isPositiveInteger = (
  value: unknown
): value is number => {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 2147483647
  );
};

// Validate booking request
const validateCreate = (
  body: unknown
): ICreateBooking => {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return validationError(
      "body",
      "Invalid request body"
    );
  }

  const data = body as Record<string, unknown>;

  if (!isPositiveInteger(data.event_id)) {
    return validationError(
      "event_id",
      "Invalid event ID"
    );
  }

  if (!isPositiveInteger(data.tickets_booked)) {
    return validationError(
      "tickets_booked",
      "Must be at least 1"
    );
  }

  return {
    event_id: data.event_id,
    tickets_booked: data.tickets_booked,
  };
};

// Validate booking ID
const validateId = (value: unknown): number => {
  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    return validationError(
      "id",
      "Invalid booking ID"
    );
  }

  const id = Number(value);

  if (!isPositiveInteger(id)) {
    return validationError(
      "id",
      "Invalid booking ID"
    );
  }

  return id;
};

export const BookingValidation = {
  validateCreate,
  validateId,
};