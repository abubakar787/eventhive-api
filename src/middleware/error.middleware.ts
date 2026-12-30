import type {
  Request,
  Response,
  NextFunction,
} from "express";

import AppError from "../errors/AppError";

const globalErrorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      console.error(error);
    }

    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors.length > 0
        ? { errors: error.errors }
        : {}),
    });

    return;
  }

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
  success: false,
  message: "Validation Error",
  errors: [
    {
      field: "body",
      message: "Invalid JSON request body",
    },
  ],
});
    return;
  }

  console.error(error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

export default globalErrorHandler;