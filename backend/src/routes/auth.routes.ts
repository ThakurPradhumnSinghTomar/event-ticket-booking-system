
import { Router } from "express";
import { register } from "../controllers/auth.controller";
import { registerSchema } from "../schemas/auth.schema";
import { validate } from "../middleware/validate";
import { login } from "../controllers/login.controller";
import { loginSchema } from "../schemas/auth.schema";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);

export default router;
