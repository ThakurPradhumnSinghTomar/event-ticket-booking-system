
import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../errors/app-error";

export function validate(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));

      return next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Validation failed",
          details,
        ),
      );
    }

    req.body = result.data;
    next();
  };
}
