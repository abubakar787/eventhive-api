import AppError from "../../errors/AppError";

import type {
  ICreateEvent,
  IUpdateEvent,
} from "./event.interface";

const validationError = (
  field: string,
  message: string
): never => {
  throw new AppError(400, "Validation Error", [
    { field, message },
  ]);
};

const getBody = (
  body: unknown
): Record<string, unknown> => {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return validationError("body", "Invalid request body");
  }

  return body as Record<string, unknown>;
};

const validateText = (
  value: unknown,
  field: string,
  maxLength?: number
): string => {
  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    return validationError(field, "Required");
  }

  const text = value.trim();

  if (
    maxLength !== undefined &&
    text.length > maxLength
  ) {
    return validationError(
      field,
      `Maximum length is ${maxLength}`
    );
  }

  return text;
};

const validateDate = (value: unknown): string => {
  if (
    typeof value !== "string" ||
    Number.isNaN(Date.parse(value))
  ) {
    return validationError("date", "Invalid date");
  }

  return new Date(value).toISOString();
};

const validateSeats = (value: unknown): number => {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 2147483647
  ) {
    return validationError(
      "total_seats",
      "Must be a positive integer"
    );
  }

  return value;
};

const validatePrice = (value: unknown): number => {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 9999999999.99 ||
    Math.abs(
      value * 100 - Math.round(value * 100)
    ) > 0.0001
  ) {
    return validationError(
      "price",
      "Must be a non-negative number with up to two decimal places"
    );
  }

  return value;
};

// Validate event creation
const validateCreate = (
  body: unknown
): ICreateEvent => {
  const data = getBody(body);

  return {
    title: validateText(data.title, "title", 255),
    description: validateText(
      data.description,
      "description"
    ),
    category: validateText(
      data.category,
      "category",
      100
    ),
    date: validateDate(data.date),
    location: validateText(
      data.location,
      "location",
      255
    ),
    total_seats: validateSeats(data.total_seats),
    price: validatePrice(data.price),
  };
};

// Validate partial event update
const validateUpdate = (
  body: unknown
): IUpdateEvent => {
  const data = getBody(body);
  const payload: IUpdateEvent = {};

  if ("title" in data) {
    payload.title = validateText(
      data.title,
      "title",
      255
    );
  }

  if ("description" in data) {
    payload.description = validateText(
      data.description,
      "description"
    );
  }

  if ("category" in data) {
    payload.category = validateText(
      data.category,
      "category",
      100
    );
  }

  if ("date" in data) {
    payload.date = validateDate(data.date);
  }

  if ("location" in data) {
    payload.location = validateText(
      data.location,
      "location",
      255
    );
  }

  if ("total_seats" in data) {
    payload.total_seats = validateSeats(
      data.total_seats
    );
  }

  if ("price" in data) {
    payload.price = validatePrice(data.price);
  }

  if (Object.keys(payload).length === 0) {
    return validationError(
      "body",
      "At least one updatable field is required"
    );
  }

  return payload;
};

// Validate event ID
const validateId = (value: unknown): number => {
  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    return validationError("id", "Invalid event ID");
  }

  const id = Number(value);

  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647
  ) {
    return validationError("id", "Invalid event ID");
  }

  return id;
};

const validateSearch = (
  value: unknown
): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    return validationError(
      "search",
      "Invalid search query"
    );
  }

  return value.trim();
};

export const EventValidation = {
  validateCreate,
  validateUpdate,
  validateId,
  validateSearch,
};