import { z } from "zod";
import { listQuerySchema } from "../../utils/list-query.js";

export const notificationListSchema = listQuerySchema
  .extend({ unreadOnly: z.enum(["true", "false"]).optional() })
  .strict();

export const notificationIdSchema = z
  .object({ id: z.string().regex(/^[\da-f]{24}$/i) })
  .strict();

export type NotificationListInput = z.infer<typeof notificationListSchema>;
