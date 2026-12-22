import { z } from "zod";

export const createOperatorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .pipe(z.email())
    .transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(128),
}).strict();
