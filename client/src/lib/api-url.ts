const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

if (process.env.NODE_ENV === "production" && !configuredApiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL must be set to the deployed API URL in production.");
}

export const apiBaseUrl = configuredApiUrl ?? "http://localhost:4000/api";
