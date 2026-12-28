import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { apiBaseUrl } from "@/lib/api-url";

export { apiBaseUrl };
export const authBaseUrl = apiBaseUrl.replace(/\/api$/, "");

export const authClient = createAuthClient({
  baseURL: authBaseUrl,
  plugins: [
    inferAdditionalFields<unknown, {
      user: { phone: { type: "string"; required: false } };
    }>(),
  ],
});
