import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { checkRateLimit, getClientIp, getStoredIdempotency, saveIdempotencyResult } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { escapeTgHtml, notifyAdminTelegram } from "@/lib/telegram-config";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const careerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(7).max(30),
  cdlClass: z.enum(["CDL-A", "CDL-B", "Owner-Operator"]),
  yearsExperience: z.coerce.number().min(0).max(50),
  homeState: z.string().min(2).max(40),
  message: z.string().max(1500).optional(),
  sourcePage: z.string().max(120).optional().default("/careers/driver"),
  website_url: z.string().optional(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/careers", req, async () => {
    ensureSeeded();
    const ip = getClientIp(req);
    if (!checkRateLimit(`career:${ip}`, 8, 60_000)) {
      return NextResponse.json({ error: "Too many submissions. Please try again shortly." }, { status: 429 });
    }

    const bounded = await readBoundedJsonBody(req, 32_768);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 20, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const parsed = careerSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Validation failed" }, { status: 400 });
    }

    if (parsed.data.website_url && parsed.data.website_url.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const idemKey = req.headers.get("idempotency-key");
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/careers");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }

    const db = getDb();
    const srcPage = parsed.data.sourcePage?.trim() || "/careers/driver";
    const res = db
      .prepare(`
        INSERT INTO driver_applications (full_name, email, phone, cdl_class, years_experience, home_state, message, source_page, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new')
      `)
      .run(
        parsed.data.fullName.trim(),
        parsed.data.email.trim(),
        parsed.data.phone.trim(),
        parsed.data.cdlClass,
        parsed.data.yearsExperience,
        parsed.data.homeState.trim(),
        parsed.data.message?.trim() || null,
        srcPage
      );

    const appId = Number(res.lastInsertRowid);
    notifyAdminTelegram(
      `👷 <b>YENİ ŞOFÖR İŞ BAŞVURUSU (#${appId})</b>\n<b>Ad Soyad:</b> ${escapeTgHtml(parsed.data.fullName.trim())}\n<b>Telefon:</b> ${escapeTgHtml(parsed.data.phone.trim())}\n<b>CDL / Eyalet:</b> ${escapeTgHtml(parsed.data.cdlClass)} · ${escapeTgHtml(parsed.data.homeState.trim())} (${parsed.data.yearsExperience} yıl)\n<b>E-posta:</b> ${escapeTgHtml(parsed.data.email.trim())}\n<b>Kaynak Sayfa:</b> ${escapeTgHtml(srcPage)}`,
      [[{ text: "👷 Başvuruları Listele", callback_data: "adm:basvurular" }]]
    );

    const out = { ok: true, id: appId, crmCategory: "driver_application" };
    saveIdempotencyResult(idemKey, "POST:/api/careers", 201, out);
    return NextResponse.json(out, { status: 201 });
  });
}
