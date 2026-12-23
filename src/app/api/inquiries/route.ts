import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { checkRateLimit, getClientIp, getStoredIdempotency, saveIdempotencyResult } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { escapeTgHtml, notifyAdminTelegram } from "@/lib/telegram-config";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const inquirySchema = z.object({
  sourcePage: z.string().max(120).default("/contact"),
  serviceSlug: z.string().max(120).optional(),
  crmCategory: z.enum(["contact_message", "service_inquiry", "truck_buy_inquiry"]).optional(),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(40).optional(),
  company: z.string().max(120).optional(),
  message: z.string().min(10).max(2000),
  website_url: z.string().optional(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/inquiries", req, async () => {
    ensureSeeded();
    const ip = getClientIp(req);
    if (!checkRateLimit(`inquiry:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many submissions. Please wait a minute." }, { status: 429 });
    }

    const bounded = await readBoundedJsonBody(req, 32_768);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 20, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const parsed = inquirySchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check your form fields." }, { status: 400 });
    }

    if (parsed.data.website_url && parsed.data.website_url.trim().length > 0) {
      return NextResponse.json({ ok: true, id: 0 }, { status: 201 });
    }

    const idemKey = req.headers.get("idempotency-key");
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/inquiries");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }

    const db = getDb();
    const srcLower = parsed.data.sourcePage.toLowerCase();
    const isTruckSalesSource =
      srcLower === "truck-sales" ||
      srcLower.startsWith("trucks-for-sale") ||
      srcLower.startsWith("/trucks-for-sale");
    const resolvedCategory =
      parsed.data.crmCategory ||
      (isTruckSalesSource
        ? "truck_buy_inquiry"
        : parsed.data.serviceSlug || srcLower.startsWith("service") || srcLower.startsWith("/services")
          ? "service_inquiry"
          : "contact_message");

    const res = db
      .prepare(`
        INSERT INTO inquiries (source_page, service_slug, crm_category, name, email, phone, company, message, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new')
      `)
      .run(
        parsed.data.sourcePage,
        parsed.data.serviceSlug || null,
        resolvedCategory,
        parsed.data.name.trim(),
        parsed.data.email.trim(),
        parsed.data.phone?.trim() || null,
        parsed.data.company?.trim() || null,
        parsed.data.message.trim()
      );

    const inqId = Number(res.lastInsertRowid);
    const tgCategoryLabel =
      resolvedCategory === "truck_buy_inquiry"
        ? "SATILIK TRUCK ALIM TALEBİ"
        : resolvedCategory === "service_inquiry"
          ? "HİZMET DANIŞMANLIK TALEBİ"
          : "YENİ İLETİŞİM MESAJI";

    notifyAdminTelegram(
      `📩 <b>${tgCategoryLabel} (#${inqId})</b>\n<b>Kaynak:</b> ${escapeTgHtml(parsed.data.sourcePage)}${parsed.data.serviceSlug ? ` (${escapeTgHtml(parsed.data.serviceSlug)})` : ""}\n<b>Gönderen:</b> ${escapeTgHtml(parsed.data.name.trim())}${parsed.data.company ? ` — ${escapeTgHtml(parsed.data.company.trim())}` : ""}\n<b>İletişim:</b> ${escapeTgHtml(parsed.data.email.trim())}${parsed.data.phone ? ` · ${escapeTgHtml(parsed.data.phone.trim())}` : ""}\n<b>Mesaj:</b> ${escapeTgHtml(parsed.data.message.trim().slice(0, 260))}`,
      [[{ text: "📩 Talepleri Gör", callback_data: "adm:basvurular" }]]
    );

    const out = { ok: true, id: inqId, crmCategory: resolvedCategory };
    saveIdempotencyResult(idemKey, "POST:/api/inquiries", 201, out);
    return NextResponse.json(out, { status: 201 });
  });
}
