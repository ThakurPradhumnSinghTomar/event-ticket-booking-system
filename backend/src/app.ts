import express from "express";
import { AppError } from "./errors/app-error";
import { errorHandler } from "./middleware/error-handler";
import authRoutes from "./routes/auth.routes";
import eventRoutes from "./routes/event.routes";
import bookingRoutes from "./routes/booking.routes";

const app = express();

app.use(express.json());


app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// Handle unknown routes.
app.use((_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
});

// Global error handler must be registered last.
app.use(errorHandler);

export default app;
