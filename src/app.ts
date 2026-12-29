import express, {
  Request,
  Response,
  NextFunction,
} from "express";

import AppError from "./errors/AppError";
import globalErrorHandler from "./middleware/error.middleware";

import { AuthRoutes } from "./modules/auth/auth.routes";
import { EventRoutes } from "./modules/event/event.routes";
import { BookingRoutes } from "./modules/booking/booking.routes";

const app = express();

app.use(express.json());

// Root route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to EventHive API",
  });
});

// Application routes
app.use("/api/v1/auth", AuthRoutes);
app.use("/api/v1/events", EventRoutes);
app.use("/api/v1/bookings", BookingRoutes);

// Handle undefined routes
app.use(
  (req: Request, res: Response, next: NextFunction) => {
    next(new AppError(404, "Route not found"));
  }
);

// Global error handler
app.use(globalErrorHandler);

export default app;