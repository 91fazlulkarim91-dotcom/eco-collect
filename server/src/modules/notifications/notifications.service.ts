import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import type { ClientSession } from "mongoose";
import { Notification } from "./notification.model.js";
import type { NotificationListInput } from "./notifications.validation.js";

export async function createNotification(input: {
  userId: string;
  type: "REQUEST" | "PAYMENT" | "RECYCLING";
  title: string;
  message: string;
  resourceId?: string;
  session?: ClientSession;
}) {
  const { session, ...record } = input;
  if (session) {
    const [notification] = await Notification.create([record], { session });
    return notification;
  }
  return Notification.create(record);
}

export async function listNotifications(
  userId: string,
  input: NotificationListInput,
) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    ["createdAt", "title", "type"],
    "createdAt",
  );
  const filter: Record<string, unknown> = { userId };
  if (input.unreadOnly === "true") filter.readAt = { $exists: false };
  if (input.unreadOnly === "false") filter.readAt = { $exists: true };
  if (input.q) {
    const search = new RegExp(escapeRegex(input.q), "i");
    filter.$or = [{ title: search }, { message: search }, { type: search }];
  }

  const [rows, total] = await Promise.all([
    Notification.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);
  return { rows, total, page, limit };
}

export async function markNotificationRead(id: string, userId: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { $set: { readAt: new Date() } },
    { new: true },
  ).lean();
  if (!notification) {
    throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification not found.");
  }
  return notification;
}

export async function markAllNotificationsRead(userId: string) {
  const result = await Notification.updateMany(
    { userId, readAt: { $exists: false } },
    { $set: { readAt: new Date() } },
  );
  return { modifiedCount: result.modifiedCount };
}
