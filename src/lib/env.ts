import fs from "node:fs";
import path from "node:path";
import { logger } from "@/lib/logger";

declare global {
  // eslint-disable-next-line no-var
  var __turanEnvValidated: boolean | undefined;
}

const PLACEHOLDER_MARKERS = ["replace-with-", "changeme", "your-secret", "example-key"];

function isPlaceholderValue(val: string | undefined): boolean {
  if (!val) return false;
  const low = val.trim().toLowerCase();
  return PLACEHOLDER_MARKERS.some((m) => low.includes(m));
}

export function validateServerEnv(): void {
  if (globalThis.__turanEnvValidated) return;

  const isProd = process.env.NODE_ENV === "production";
  const strictEnvOnly = process.env.REQUIRE_ENV_SECRETS === "true";

  const secretVars = [
    "ADMIN_PORTAL_SECRET",
    "AUTH_SESSION_SECRET",
    "GPS_WEBHOOK_SECRET",
    "AI_API_KEY",
    "GEMINI_API_KEY",
  ];

  // 1. Always reject placeholder secrets in production
  if (isProd) {
    for (const key of secretVars) {
      const val = process.env[key];
      if (isPlaceholderValue(val)) {
        throw new Error(`[BOOT_ENV_FAIL] Environment variable ${key} contains an unsafe template placeholder.`);
      }
    }
  }

  // 2. Enforce strong length whenever cryptographic secrets are provided in env
  for (const key of ["ADMIN_PORTAL_SECRET", "AUTH_SESSION_SECRET"]) {
    const val = process.env[key];
    if (val && val.trim().length < 32) {
      throw new Error(`[BOOT_ENV_FAIL] Environment variable ${key} must be at least 32 characters long.`);
    }
  }

  const hasEnvPortal = Boolean(process.env.ADMIN_PORTAL_SECRET && process.env.ADMIN_PORTAL_SECRET.length >= 32);
  const hasEnvSession = Boolean(process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.length >= 32);

  if (strictEnvOnly && (!hasEnvPortal || !hasEnvSession || !process.env.GPS_WEBHOOK_SECRET)) {
    throw new Error(
      "[BOOT_ENV_FAIL] REQUIRE_ENV_SECRETS=true requires ADMIN_PORTAL_SECRET, AUTH_SESSION_SECRET, and GPS_WEBHOOK_SECRET in environment."
    );
  }

  if (!hasEnvPortal || !hasEnvSession) {
    const keyFile = path.join(process.cwd(), "data", ".runtime-keys.json");
    if (isProd && !fs.existsSync(keyFile)) {
      logger.warn("boot_runtime_keys_bootstrap", {
        message: "Secrets not supplied via env; initializing local runtime key store in data/.runtime-keys.json",
      });
    } else if (isProd) {
      logger.info("boot_runtime_keys_loaded", { source: "data/.runtime-keys.json" });
    }
  }

  // 3. Ensure writable database directory upfront
  const dbPath = process.env.DATABASE_PATH
    ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
    : path.join(process.cwd(), "data", "turan-logistics.db");
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  fs.accessSync(dbDir, fs.constants.W_OK);

  globalThis.__turanEnvValidated = true;
  logger.info("boot_env_validated", {
    nodeEnv: process.env.NODE_ENV || "development",
    appEnv: process.env.APP_ENV || (isProd ? "production" : "development"),
    strictEnvOnly,
    hasExternalAiKey: Boolean(process.env.GEMINI_API_KEY || process.env.AI_API_KEY),
  });
}
