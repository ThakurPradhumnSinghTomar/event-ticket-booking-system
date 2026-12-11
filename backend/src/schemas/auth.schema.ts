import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .min(1, { error: "Email is required" })
    .email({ error: "Invalid email address" }),

  password: z
    .string({ error: "Password is required" })
    .min(1, { error: "Password is required" })
    .min(8, {
      error: "Password must be at least 8 characters",
    }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export const loginSchema = registerSchema;