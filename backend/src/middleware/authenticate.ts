import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../errors/app-error";

export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return next(
      new AppError(401, "UNAUTHORIZED", "Authentication required"),
    );
  }

  const token = authorization.slice("Bearer ".length);

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      typeof decoded.role !== "string"
    ) {
      return next(
        new AppError(401, "UNAUTHORIZED", "Invalid or expired token"),
      );
    }

    const payload = decoded as JwtPayload;

    req.user = {
      id: payload.sub as string,
      role: payload.role as string,
    };

    next();
  } catch {
    next(
      new AppError(401, "UNAUTHORIZED", "Invalid or expired token"),
    );
  }
};