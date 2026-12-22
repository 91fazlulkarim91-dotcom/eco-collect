import type { RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { AppError } from "../../utils/app-error.js";
import { uploadWasteImage } from "./uploads.service.js";

export const uploadWasteImageController: RequestHandler = asyncHandler(
  async (request, response) => {
    if (!Buffer.isBuffer(request.body)) {
      throw new AppError(400, "IMAGE_REQUIRED", "Upload an image file.");
    }
    const result = await uploadWasteImage(
      request.authUser!.id,
      request.body,
      request.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "",
    );
    response.status(201).json({ data: result });
  },
);
