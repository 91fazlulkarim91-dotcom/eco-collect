const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const productionApiUrl = "https://eco-collect-o1oh.vercel.app/api";

function isLoopbackUrl(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

export const apiBaseUrl =
  process.env.NODE_ENV === "production"
    ? configuredApiUrl && !isLoopbackUrl(configuredApiUrl)
      ? configuredApiUrl
      : productionApiUrl
    : configuredApiUrl ?? "http://localhost:4000/api";
