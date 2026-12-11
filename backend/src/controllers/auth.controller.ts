
import type { RequestHandler } from "express";
import { registerUser } from "../services/auth.service";

export const register: RequestHandler = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);

    res.status(201).json({
      user,
    });
  } catch (error) {
    next(error);
  }
};
