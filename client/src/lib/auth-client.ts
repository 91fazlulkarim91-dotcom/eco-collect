import { createAuthClient } from "better-auth/react";

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:4000/api";
export const authBaseUrl = apiBaseUrl.replace(/\/api$/, "");

export const authClient = createAuthClient({ baseURL: authBaseUrl });
