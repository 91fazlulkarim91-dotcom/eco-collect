import type { RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import type { NotificationListInput } from "./notifications.validation.js";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.service.js";

export const listNotificationsController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<NotificationListInput>(response);
    const result = await listNotifications(request.authUser!.id, input);
    sendPage(
      response,
      result.rows.map(serializeRecord),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const markNotificationReadController: RequestHandler = asyncHandler(
  async (request, response) => {
    const notification = await markNotificationRead(
      getRouteParam(request, "id"),
      request.authUser!.id,
    );
    response.status(200).json({ data: serializeRecord(notification) });
  },
);

export const markAllNotificationsReadController: RequestHandler = asyncHandler(
  async (request, response) => {
    const result = await markAllNotificationsRead(request.authUser!.id);
    response.status(200).json({ data: result });
  },
);
