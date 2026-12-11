
import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error";

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    return next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required",
      ),
    );
  }

  if (req.user.role !== "ADMIN") {
    return next(
      new AppError(
        403,
        "FORBIDDEN",
        "Admin access required",
      ),
    );
  }

  next();
};
