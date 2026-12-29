import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";

import config from "../config/env";
import AppError from "../errors/AppError";

import type {
  UserRole,
} from "../modules/auth/auth.interface";

// Authenticate the request
const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    throw new AppError(401, "Unauthorized access");
  }

  // Support Bearer token and raw token
  const token = authorization
    .replace(/^Bearer\s+/i, "")
    .trim();

  if (!token) {
    throw new AppError(401, "Unauthorized access");
  }

  if (!config.jwtSecret) {
    throw new AppError(500, "JWT configuration is missing");
  }

  try {
    const decoded = jwt.verify(
      token,
      config.jwtSecret,
      {
        algorithms: ["HS256"],
      }
    );

    if (
      typeof decoded !== "object" ||
      typeof decoded.id !== "number" ||
      !Number.isSafeInteger(decoded.id) ||
      decoded.id <= 0 ||
      (
        decoded.role !== "attendee" &&
        decoded.role !== "organizer"
      )
    ) {
      throw new AppError(401, "Invalid token");
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  next();
};

// Authorize specific user roles
const authorize = (...allowedRoles: UserRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      throw new AppError(401, "Unauthorized access");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden access");
    }

    next();
  };
};

export { authenticate, authorize };