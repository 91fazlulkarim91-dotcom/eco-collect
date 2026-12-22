import { z } from "zod";
import { apiBaseUrl, authBaseUrl } from "@/lib/auth-client";

const accessTokenSchema = z.object({ token: z.string().min(1) });
const apiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function authenticatedApiRequest(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const tokenResponse = await fetch(`${authBaseUrl}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!tokenResponse.ok) {
    throw new ApiRequestError("Your session has expired. Sign in again.", 401);
  }

  const { token } = accessTokenSchema.parse(await tokenResponse.json());
  const response = await fetch(`${apiBaseUrl}/v1${path}`, {
    ...init,
    headers: {
      ...(typeof init.body === "string"
        ? { "content-type": "application/json" }
        : {}),
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(payload);
    throw new ApiRequestError(
      parsedError.success
        ? parsedError.data.error.message
        : "The request could not be completed.",
      response.status,
      parsedError.success ? parsedError.data.error.code : undefined,
    );
  }
  return payload;
}