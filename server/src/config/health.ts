import type { Db } from "mongodb";

export interface HealthDiagnostic {
  status: "ok" | "unavailable";
  database: "connected" | "disconnected";
  stripeConfigured: boolean;
  stripeMode: "test" | "live" | "unknown" | "missing";
  webhookConfigured: boolean;
  monthlyPriceConfigured: boolean;
  yearlyPriceConfigured: boolean;
  databaseName: string;
}

export function getStripeMode(secretKey?: string): HealthDiagnostic["stripeMode"] {
  if (!secretKey) return "missing";
  if (secretKey.includes("_test_")) return "test";
  if (secretKey.includes("_live_")) return "live";
  return "unknown";
}

export function buildHealthDiagnostic(
  databaseConnected: boolean,
  stripeSecretKey?: string,
  webhookSecret?: string,
  monthlyPriceId?: string,
  yearlyPriceId?: string,
  databaseName = "UNKNOWN",
): HealthDiagnostic {
  return {
    status: databaseConnected ? "ok" : "unavailable",
    database: databaseConnected ? "connected" : "disconnected",
    stripeConfigured: Boolean(stripeSecretKey),
    stripeMode: getStripeMode(stripeSecretKey),
    webhookConfigured: Boolean(webhookSecret),
    monthlyPriceConfigured: Boolean(monthlyPriceId),
    yearlyPriceConfigured: Boolean(yearlyPriceId),
    databaseName,
  };
}

export async function pingDatabase(database: Db): Promise<boolean> {
  try {
    await database.admin().ping();
    return true;
  } catch (error) {
    const errorCode =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : undefined;
    console.error("Database health ping failed:", {
      name: error instanceof Error ? error.name : "UnknownError",
      ...(errorCode ? { code: errorCode } : {}),
    });
    return false;
  }
}
