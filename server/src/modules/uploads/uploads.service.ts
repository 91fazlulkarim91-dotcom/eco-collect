import { createHash } from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageBytes = 5 * 1024 * 1024;

export function createCloudinarySignature(
  parameters: Record<string, string>,
  apiSecret: string,
) {
  const serialized = Object.entries(parameters)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return createHash("sha1")
    .update(`${serialized}${apiSecret}`)
    .digest("hex");
}

export async function uploadWasteImage(
  customerId: string,
  image: Buffer,
  contentType: string,
) {
  const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = env;
  if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
    throw new AppError(
      503,
      "IMAGE_UPLOAD_NOT_CONFIGURED",
      "Waste image uploads are not configured.",
    );
  }
  if (!allowedImageTypes.has(contentType)) {
    throw new AppError(
      415,
      "UNSUPPORTED_IMAGE_TYPE",
      "Upload a JPEG, PNG, or WebP image.",
    );
  }
  if (image.length === 0 || image.length > maxImageBytes) {
    throw new AppError(
      413,
      "IMAGE_SIZE_INVALID",
      "Images must be between 1 byte and 5 MB.",
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = `ecocollect/customers/${customerId}/waste-images`;
  const signature = createCloudinarySignature(
    { folder, timestamp },
    cloudinaryApiSecret,
  );
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(image)], { type: contentType }),
    "waste-image",
  );
  form.append("api_key", cloudinaryApiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
    { method: "POST", body: form },
  );
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new AppError(
      502,
      "IMAGE_UPLOAD_FAILED",
      "The image could not be uploaded. Try again.",
    );
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("secure_url" in payload) ||
    typeof payload.secure_url !== "string" ||
    !payload.secure_url.startsWith(
      `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/`,
    )
  ) {
    throw new AppError(
      502,
      "IMAGE_UPLOAD_INVALID_RESPONSE",
      "The image service returned an invalid response.",
    );
  }
  return { imageUrl: payload.secure_url };
}
