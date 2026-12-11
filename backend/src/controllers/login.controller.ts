import type { RequestHandler } from "express";
import { loginUser } from "../services/auth.service";

export const login: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};