import type { Request, Response } from "express";
import { requireAdmin } from "./require-admin";

describe("requireAdmin middleware", () => {
  it("should reject a request without an authenticated user", () => {
    const req = {
      user: undefined,
    } as unknown as Request;

    const next = jest.fn();

    requireAdmin(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: "UNAUTHORIZED",
        message: "Authentication required",
      })
    );
  });

  it("should reject an authenticated regular user", () => {
    const req = {
      user: {
        id: "user-123",
        role: "USER",
      },
    } as Request;

    const next = jest.fn();

    requireAdmin(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: "FORBIDDEN",
        message: "Admin access required",
      })
    );
  });

  it("should allow an authenticated admin user", () => {
    const req = {
      user: {
        id: "admin-123",
        role: "ADMIN",
      },
    } as Request;

    const next = jest.fn();

    requireAdmin(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });
});
