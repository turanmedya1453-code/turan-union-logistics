import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword } from "@/lib/crypto";
import {
  checkRateLimit,
  createSessionCookieHeader,
  getClientIp,
  recordAuditLog,
  verifyEncryptedCustomerRouteToken,
} from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  companyName: z.string().min(2).max(120),
  phone: z.string().min(7).max(30),
  portalToken: z.string().min(20),
  website_url: z.string().optional(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/auth/register", req, async () => {
    ensureSeeded();
    const ip = getClientIp(req);
    if (!checkRateLimit(`register:${ip}`, 8, 60_000)) {
      return NextResponse.json({ error: "Too many registration attempts. Please try again shortly." }, { status: 429 });
    }

    const bounded = await readBoundedJsonBody(req, 16_384);
    if (!bounded.ok) return bounded.response;

    const rawText = bounded.rawText;
    const body = bounded.data;
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 15, inspectBodyText: rawText });
    if (guardErr) return guardErr;

    const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Validation failed." }, { status: 400 });
  }

  if (!verifyEncryptedCustomerRouteToken(parsed.data.portalToken)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (parsed.data.website_url && parsed.data.website_url.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE lower(email) = lower(?)").get(parsed.data.email.trim());
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const userRes = db
    .prepare(`
      INSERT INTO users (email, password_hash, name, role, company_name, phone, status, permissions_json)
      VALUES (?, ?, ?, 'customer', ?, ?, 'active', ?)
    `)
    .run(
      parsed.data.email.trim().toLowerCase(),
      hashPassword(parsed.data.password),
      parsed.data.name.trim(),
      parsed.data.companyName.trim(),
      parsed.data.phone.trim(),
      JSON.stringify(["portal:read", "quotes:create", "documents:upload"])
    );

  const userId = Number(userRes.lastInsertRowid);
  const accountCode = `TU-CUST-${1050 + userId}`;

  db.prepare(`
    INSERT INTO customers (user_id, company_name, account_code, primary_contact)
    VALUES (?, ?, ?, ?)
  `).run(userId, parsed.data.companyName.trim(), accountCode, parsed.data.name.trim());

  const cookie = createSessionCookieHeader({
    uid: userId,
    role: "customer",
    email: parsed.data.email.trim().toLowerCase(),
    name: parsed.data.name.trim(),
  });

  recordAuditLog({
    actorUserId: userId,
    actorEmail: parsed.data.email.trim().toLowerCase(),
    action: "CUSTOMER_REGISTERED",
    targetType: "user",
    targetId: userId,
    ipAddress: ip,
  });

  const res = NextResponse.json(
    {
      user: {
        id: userId,
        email: parsed.data.email.trim().toLowerCase(),
        name: parsed.data.name.trim(),
        role: "customer",
        companyName: parsed.data.companyName.trim(),
      },
    },
    { status: 201 }
  );
  res.cookies.set(cookie);
  return res;
  });
}
