import AppError from "../../errors/AppError";

import type {
  ISignup,
  ILogin,
} from "./auth.interface";

const isObject = (
  value: unknown
): value is Record<string, unknown> => {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
};

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validationError = (
  field: string,
  message: string
): never => {
  throw new AppError(400, "Validation Error", [
    { field, message },
  ]);
};

// Validate signup request
const validateSignup = (body: unknown): ISignup => {
  if (!isObject(body)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const { name, email, password, role } = body;

  if (
    typeof name !== "string" ||
    name.trim().length === 0 ||
    name.trim().length > 255
  ) {
    return validationError("name", "Invalid name");
  }

  if (
    typeof email !== "string" ||
    email.trim().length > 255 ||
    !isValidEmail(email.trim())
  ) {
    return validationError("email", "Invalid email address");
  }

  if (
    typeof password !== "string" ||
    password.length < 6 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return validationError(
      "password",
      "Password must have at least 6 characters and at most 72 bytes"
    );
  }

  if (
    role !== undefined &&
    role !== "attendee" &&
    role !== "organizer"
  ) {
    return validationError("role", "Invalid user role");
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role: role ?? "attendee",
  };
};

// Validate login request
const validateLogin = (body: unknown): ILogin => {
  if (!isObject(body)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const { email, password } = body;

  if (
    typeof email !== "string" ||
    email.trim().length > 255 ||
    !isValidEmail(email.trim())
  ) {
    return validationError("email", "Invalid email address");
  }

  if (
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return validationError("password", "Invalid password");
  }

  return {
    email: email.trim().toLowerCase(),
    password,
  };
};

export const AuthValidation = {
  validateSignup,
  validateLogin,
};