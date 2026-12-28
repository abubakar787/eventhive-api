
import express, { Request, Response } from "express";

const app = express();

// Parse JSON request bodies
app.use(express.json());

// Root route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to EventHive API",
  });
});

export default app;
