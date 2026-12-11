import type { RequestHandler } from "express";

export const getMe: RequestHandler = (req, res) => {
  res.status(200).json({
    user: {
      id: req.user!.id,
      role: req.user!.role,
    },
  });
};