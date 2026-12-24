
import { z } from "zod";

const conversationMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000),
  })
  .strict();

export const assistantMessageSchema = z
  .object({
    messages: z
      .array(conversationMessageSchema)
      .min(1, "At least one message is required")
      .max(20, "Maximum 20 messages are allowed"),
  })
  .strict()
  .superRefine((data, ctx) => {
    const { messages } = data;

    if (messages[0]?.role !== "user") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Conversation must start with a user message",
        path: ["messages", 0, "role"],
      });
    }

    for (let i = 1; i < messages.length; i++) {
      const currentMessage = messages[i];
      const previousMessage = messages[i - 1];

      if (
        currentMessage &&
        previousMessage &&
        currentMessage.role === previousMessage.role
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Messages must alternate between user and assistant",
          path: ["messages", i, "role"],
        });
      }
    }

    if (messages[messages.length - 1]?.role !== "user") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "The latest message must be from the user",
        path: ["messages", messages.length - 1, "role"],
      });
    }
  });

export type AssistantMessageInput = z.infer<
  typeof assistantMessageSchema
>;
