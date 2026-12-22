import { z } from "zod";

export const assistantMessageSchema = z
  .object({
    message: z.string().trim().min(2).max(4000),
  })
  .strict();

export type AssistantMessageInput = z.infer<typeof assistantMessageSchema>;
