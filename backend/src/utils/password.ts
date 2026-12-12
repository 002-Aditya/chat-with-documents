import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((pw) => /[A-Z]/.test(pw), "Password must include at least 1 uppercase letter")
  .refine((pw) => /[a-z]/.test(pw), "Password must include at least 1 lowercase letter")
  .refine((pw) => /[0-9]/.test(pw), "Password must include at least 1 number")
  .refine((pw) => /[^A-Za-z0-9]/.test(pw), "Password must include at least 1 special character");
