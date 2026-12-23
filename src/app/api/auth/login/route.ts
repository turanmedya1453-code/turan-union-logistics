import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { decryptField, hashToken, verifyPassword } from "@/lib/crypto";
import {
  checkRateLimit,
  createSessionCookieHeader,
  getClientIp,
  recordAuditLog,
  recordSecurityAlert,
  verifyEncryptedAdminRouteToken,
  verifyEncryptedCustomerRouteToken,
  verifyEncryptedDriverRouteToken,
} from "@/lib/auth";
import { enforceApiSecurityGuard, registerThreatStrike } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";
import { verifyTotpCode } from "@/lib/totp";

const loginSchema = z.object({
  email: z.string().min(3).max(128),
  password: z.string().min(6).max(128),
  portal: z.enum(["customer", "driver", "admin"]),
  adminToken: z.string().optional(),
  portalToken: z.string().optional(),
  totpCode: z.string().max(32).optional(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/auth/login", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody<Record<string, unknown>>(req, 16_384);
    if (!bounded.ok) return bounded.response;

    const rawText = bounded.rawText;
    const parsedRaw = bounded.data;
    const ip = getClientIp(req);

    const guardErr = enforceApiSecurityGuard(req, {
      maxPerMin: 15,
      inspectBodyText: rawText,
      isAdminRoute: parsedRaw.portal === "admin",
    });
    if (guardErr) return guardErr;

  const parsed = loginSchema.safeParse(parsedRaw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide a valid email and password." }, { status: 400 });
  }

  const { email, password, portal, adminToken, portalToken, totpCode } = parsed.data;
  const presentedToken = portalToken || adminToken;

  if (portal === "admin") {
    if (!presentedToken || !verifyEncryptedAdminRouteToken(presentedToken)) {
      recordSecurityAlert({
        severity: "critical",
        alertType: "INVALID_ADMIN_TOKEN_LOGIN",
        ipAddress: ip,
        path: "/api/auth/login",
        details: `Attempted admin login with invalid token for ${email}`,
      });
      registerThreatStrike(ip, "Invalid admin route token", "/api/auth/login", false);
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
  } else if (portal === "driver") {
    if (!presentedToken || !verifyEncryptedDriverRouteToken(presentedToken)) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
  } else if (portal === "customer") {
    if (!presentedToken || !verifyEncryptedCustomerRouteToken(presentedToken)) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
  }

  const db = getDb();
  const user = db
    .prepare(`
      SELECT id, email, password_hash, name, role, status, company_name,
             totp_secret_enc, totp_enabled, backup_codes_hash_json, static_2fa_hash, failed_login_count, locked_until
      FROM users WHERE lower(email) = lower(?)
    `)
    .get(email.trim()) as
    | {
        id: number;
        email: string;
        password_hash: string;
        name: string;
        role: "admin" | "dispatcher" | "customer" | "driver";
        status: string;
        company_name: string | null;
        totp_secret_enc: string | null;
        totp_enabled: number;
        backup_codes_hash_json: string | null;
        static_2fa_hash: string | null;
        failed_login_count: number;
        locked_until: string | null;
      }
    | undefined;

  // Account Lockout Check
  if (user?.locked_until) {
    const lockRow = db.prepare("SELECT CASE WHEN datetime(?) > datetime('now') THEN 1 ELSE 0 END as locked").get(user.locked_until) as { locked: number };
    if (lockRow.locked === 1) {
      return NextResponse.json({ error: "Account temporarily locked due to failed attempts. Try again in 15 minutes." }, { status: 423 });
    }
  }

  if (!user || !verifyPassword(password, user.password_hash)) {
    recordAuditLog({
      actorEmail: email,
      action: "LOGIN_FAILED",
      targetType: "auth",
      details: { portal },
      ipAddress: ip,
    });
    if (user) {
      const nextFails = (user.failed_login_count || 0) + 1;
      if (nextFails >= 5) {
        db.prepare("UPDATE users SET failed_login_count = ?, locked_until = datetime('now', '+15 minutes') WHERE id = ?").run(nextFails, user.id);
        recordSecurityAlert({
          severity: "critical",
          alertType: "ACCOUNT_BRUTE_FORCE_LOCKOUT",
          ipAddress: ip,
          path: `/api/auth/login (${portal})`,
          details: `Account ${email} locked for 15 minutes after ${nextFails} failed attempts`,
        });
        registerThreatStrike(ip, "Brute-force account lockout", "/api/auth/login", false);
      } else {
        db.prepare("UPDATE users SET failed_login_count = ? WHERE id = ?").run(nextFails, user.id);
      }
    }
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.status !== "active") {
    return NextResponse.json({ error: "Account is suspended. Contact operations support." }, { status: 403 });
  }

  if (portal === "customer" && user.role !== "customer") {
    return NextResponse.json({ error: "Please use the appropriate portal for your account role." }, { status: 403 });
  }
  if (portal === "driver" && user.role !== "driver") {
    return NextResponse.json({ error: "Driver portal access requires an active CDL driver account." }, { status: 403 });
  }
  if (portal === "admin" && user.role !== "admin" && user.role !== "dispatcher") {
    return NextResponse.json({ error: "Administrator privileges required." }, { status: 403 });
  }

    // Enforce 2FA (Persistent 2FA Passcode OR TOTP / Backup Code) for Admin / Dispatcher portal
    if (portal === "admin" && user.totp_enabled === 1) {
      if (!totpCode || !totpCode.trim()) {
        return NextResponse.json(
          {
            requires2FA: true,
            error: "Enter your 2FA security passcode.",
          },
          { status: 401 }
        );
      }

      if (!checkRateLimit(`2fa:${ip}:${user.id}`, 5, 5 * 60_000)) {
        return NextResponse.json(
          { requires2FA: true, error: "Too many 2FA attempts. Please wait 5 minutes." },
          { status: 429, headers: { "Retry-After": "300" } }
        );
      }

    const rawInput = totpCode.trim();
    let twoFaPassed = user.static_2fa_hash ? verifyPassword(rawInput, user.static_2fa_hash) : false;

    if (!twoFaPassed && user.totp_secret_enc) {
      const secret = decryptField(user.totp_secret_enc);
      twoFaPassed = secret ? verifyTotpCode(secret, rawInput.toUpperCase(), 1) : false;
    }

    // Fallback: verify single-use backup code
    if (!twoFaPassed && user.backup_codes_hash_json) {
      try {
        const hashes = JSON.parse(user.backup_codes_hash_json) as string[];
        const targetHash = hashToken(rawInput.toUpperCase());
        const matchIdx = hashes.findIndex((h) => h === targetHash);
        if (matchIdx !== -1) {
          twoFaPassed = true;
          hashes.splice(matchIdx, 1);
          db.prepare("UPDATE users SET backup_codes_hash_json = ? WHERE id = ?").run(JSON.stringify(hashes), user.id);
          recordAuditLog({
            actorUserId: user.id,
            actorEmail: user.email,
            action: "ADMIN_2FA_BACKUP_CODE_USED",
            targetType: "auth",
            details: { remainingBackupCodes: hashes.length },
            ipAddress: ip,
          });
        }
      } catch {
        // ignore
      }
    }

    if (!twoFaPassed) {
      const nextFails = (user.failed_login_count || 0) + 1;
      if (nextFails >= 5) {
        db.prepare("UPDATE users SET failed_login_count = ?, locked_until = datetime('now', '+15 minutes') WHERE id = ?").run(
          nextFails,
          user.id
        );
        registerThreatStrike(ip, "2FA brute-force lockout", "/api/auth/login", false);
      } else {
        db.prepare("UPDATE users SET failed_login_count = ? WHERE id = ?").run(nextFails, user.id);
      }
      recordSecurityAlert({
        severity: nextFails >= 5 ? "critical" : "high",
        alertType: nextFails >= 5 ? "ADMIN_2FA_BRUTE_FORCE_LOCKOUT" : "ADMIN_2FA_FAILED",
        ipAddress: ip,
        path: "/api/auth/login (admin)",
        details: `Invalid 2FA TOTP code presented for ${user.email} (attempt ${nextFails})`,
      });
      return NextResponse.json({ requires2FA: true, error: "Invalid 2FA verification code." }, { status: 401 });
    }
  }

  // Reset failed login counter on clean authentication
  db.prepare("UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = ?").run(user.id);

  const cookie = createSessionCookieHeader(
    { uid: user.id, role: user.role, email: user.email, name: user.name },
    { ipAddress: ip, userAgent: req.headers.get("user-agent") || undefined }
  );

  recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "LOGIN_SUCCESS",
    targetType: "auth",
    details: { portal, role: user.role, twoFactorVerified: portal === "admin" && user.totp_enabled === 1 },
    ipAddress: ip,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyName: user.company_name,
    },
  });
  res.cookies.set(cookie);
  return res;
  });
}
