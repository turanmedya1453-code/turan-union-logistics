import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import {
  decryptPortalRouteToken,
  hashToken,
  signSessionToken,
  timingSafeEqualHex,
  verifySessionToken,
  type PortalScope,
  type SessionTokenPayload,
} from "./crypto";
import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { escapeTgHtml, notifyAdminTelegram } from "./telegram-config";

export const SESSION_COOKIE_NAME = "tu_session";

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  try {
    const db = getDb();
    const row = db.prepare("SELECT count, reset_at FROM rate_limits WHERE bucket_key = ?").get(key) as
      | { count: number; reset_at: number }
      | undefined;
    if (!row || row.reset_at < now) {
      db.prepare("INSERT OR REPLACE INTO rate_limits (bucket_key, count, reset_at) VALUES (?, 1, ?)").run(
        key,
        now + windowMs
      );
      return true;
    }
    if (row.count >= maxRequests) {
      return false;
    }
    db.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket_key = ?").run(key);
    return true;
  } catch {
    const entry = rateBuckets.get(key);
    if (!entry || entry.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= maxRequests) {
      return false;
    }
    entry.count += 1;
    return true;
  }
}

export function getStoredIdempotency(
  idemKey: string | null,
  route: string
): { statusCode: number; payload: unknown } | null {
  if (!idemKey) return null;
  const clean = idemKey.trim().slice(0, 128);
  if (!clean) return null;
  try {
    const db = getDb();
    db.prepare("DELETE FROM idempotency_keys WHERE expires_at <= datetime('now')").run();
    const row = db
      .prepare("SELECT status_code, response_json FROM idempotency_keys WHERE idem_key = ? AND route = ?")
      .get(clean, route) as { status_code: number; response_json: string } | undefined;
    if (!row) return null;
    return { statusCode: row.status_code, payload: JSON.parse(row.response_json) };
  } catch {
    return null;
  }
}

export function saveIdempotencyResult(
  idemKey: string | null,
  route: string,
  statusCode: number,
  payload: unknown
): void {
  if (!idemKey) return;
  const clean = idemKey.trim().slice(0, 128);
  if (!clean) return;
  try {
    const db = getDb();
    db.prepare(
      "INSERT OR REPLACE INTO idempotency_keys (idem_key, route, status_code, response_json, expires_at) VALUES (?, ?, ?, ?, datetime('now', '+24 hours'))"
    ).run(clean, route, statusCode, JSON.stringify(payload));
  } catch {
    // non-fatal
  }
}

export function getClientIp(req?: NextRequest): string {
  if (!req) return "127.0.0.1";
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  if (process.env.TRUST_PROXY !== "false") {
    const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (xff) return xff;
  }
  return req.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function isIpBlocked(ipAddress: string): boolean {
  try {
    const db = getDb();
    const row = db.prepare("SELECT ip_address FROM blocked_ips WHERE ip_address = ?").get(ipAddress);
    return Boolean(row);
  } catch {
    return false;
  }
}

export function isSessionActive(jti: string): boolean {
  try {
    const db = getDb();
    const row = db.prepare("SELECT revoked FROM auth_sessions WHERE jti = ?").get(jti) as { revoked: number } | undefined;
    if (row && row.revoked === 1) return false;
    return true;
  } catch {
    return true;
  }
}

export async function getSession(): Promise<SessionTokenPayload | null> {
  ensureSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifySessionToken(token);
  if (!parsed || !isSessionActive(parsed.jti)) return null;
  return parsed;
}

export function getSessionFromRequest(req: NextRequest): SessionTokenPayload | null {
  ensureSeeded();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifySessionToken(token);
  if (!parsed || !isSessionActive(parsed.jti)) return null;
  return parsed;
}

export function createSessionCookieHeader(
  payload: Omit<SessionTokenPayload, "exp" | "jti">,
  meta?: { ipAddress?: string; userAgent?: string }
) {
  const token = signSessionToken(payload);
  const decoded = verifySessionToken(token);
  if (decoded) {
    try {
      const db = getDb();
      db.prepare(`
        INSERT OR REPLACE INTO auth_sessions (jti, user_id, email, role, ip_address, user_agent, revoked, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, datetime(?, 'unixepoch'))
      `).run(
        decoded.jti,
        decoded.uid,
        decoded.email,
        decoded.role,
        meta?.ipAddress || "127.0.0.1",
        (meta?.userAgent || "Browser").slice(0, 200),
        decoded.exp
      );
    } catch {
      // non-fatal
    }
  }
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export function revokeSessionByJti(jti: string): void {
  try {
    const db = getDb();
    db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE jti = ?").run(jti);
  } catch {
    // non-fatal
  }
}

export function recordSecurityAlert(params: {
  severity: "low" | "medium" | "high" | "critical";
  alertType: string;
  ipAddress: string;
  path?: string;
  details: string;
}): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO security_alerts (severity, alert_type, ip_address, path, details)
      VALUES (?, ?, ?, ?, ?)
    `).run(params.severity, params.alertType, params.ipAddress, params.path || null, params.details);

    if (params.severity === "high" || params.severity === "critical") {
      notifyAdminTelegram(
        `🛡️ <b>GÜVENLİK UYARISI (${escapeTgHtml(params.severity.toUpperCase())})</b>\n<b>Tür:</b> ${escapeTgHtml(params.alertType)}\n<b>IP:</b> <code>${escapeTgHtml(params.ipAddress)}</code>\n<b>Yol:</b> ${escapeTgHtml(params.path || "-")}\n<b>Detay:</b> ${escapeTgHtml(params.details)}`,
        [[{ text: "🛡️ Engelli IP'leri Yönet", callback_data: "adm:engeller" }]]
      );
    }
  } catch {
    // non-fatal
  }
}

const PORTAL_SETTING_KEYS: Record<PortalScope, { hashKey: string; keyIdKey: string }> = {
  "turan-ops-admin": { hashKey: "admin_route_token_hash", keyIdKey: "admin_route_key_id" },
  "turan-driver-portal": { hashKey: "driver_route_token_hash", keyIdKey: "driver_route_key_id" },
  "turan-customer-portal": { hashKey: "customer_route_token_hash", keyIdKey: "customer_route_key_id" },
};

export function verifyEncryptedPortalRouteToken(scope: PortalScope, token: string): boolean {
  ensureSeeded();
  const payload = decryptPortalRouteToken(scope, token);
  if (!payload) return false;

  const { hashKey, keyIdKey } = PORTAL_SETTING_KEYS[scope];
  const db = getDb();
  const rowHash = db.prepare("SELECT value FROM system_settings WHERE key = ?").get(hashKey) as { value: string } | undefined;
  const rowKeyId = db.prepare("SELECT value FROM system_settings WHERE key = ?").get(keyIdKey) as { value: string } | undefined;

  if (!rowHash || !rowKeyId) return false;
  if (payload.keyId !== rowKeyId.value) return false;

  return timingSafeEqualHex(hashToken(token), rowHash.value);
}

export function verifyEncryptedAdminRouteToken(token: string): boolean {
  return verifyEncryptedPortalRouteToken("turan-ops-admin", token);
}

export function verifyEncryptedDriverRouteToken(token: string): boolean {
  return verifyEncryptedPortalRouteToken("turan-driver-portal", token);
}

export function verifyEncryptedCustomerRouteToken(token: string): boolean {
  return verifyEncryptedPortalRouteToken("turan-customer-portal", token);
}

export function recordAuditLog(params: {
  actorUserId?: number | null;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO audit_logs (actor_user_id, actor_email, action, target_type, target_id, details_json, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      params.actorUserId ?? null,
      params.actorEmail,
      params.action,
      params.targetType,
      params.targetId != null ? String(params.targetId) : null,
      params.details ? JSON.stringify(params.details) : null,
      params.ipAddress ?? "unknown"
    );
  } catch {
    // non-fatal
  }
}

export function hasRole(session: SessionTokenPayload | null, allowed: Array<SessionTokenPayload["role"]>): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}
