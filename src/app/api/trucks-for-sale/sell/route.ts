import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { checkRateLimit, getClientIp, getStoredIdempotency, saveIdempotencyResult } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { escapeTgHtml, notifyAdminTelegram } from "@/lib/telegram-config";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const sellTruckSchema = z.object({
  sellerName: z.string().min(2).max(100),
  sellerEmail: z.string().email(),
  sellerPhone: z.string().min(7).max(40),
  companyName: z.string().max(120).optional(),
  make: z.string().min(2).max(80),
  model: z.string().min(1).max(80),
  year: z.coerce.number().int().min(1985).max(2030),
  mileage: z.coerce.number().int().min(0).max(5_000_000),
  askingPriceUsd: z.coerce.number().min(500).max(5_000_000),
  location: z.string().min(2).max(120),
  vin: z.string().max(40).optional(),
  engine: z.string().max(120).optional(),
  transmission: z.string().max(120).optional(),
  fuelType: z.string().max(60).optional().default("Diesel"),
  conditionNotes: z.string().min(8).max(2500),
  sourcePage: z.string().max(120).optional().default("/trucks-for-sale"),
  website_url: z.string().optional(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/trucks-for-sale/sell", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody(req, 32_768);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 20, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const ip = getClientIp(req);
    const parsed = sellTruckSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid truck submission fields." }, { status: 400 });
    }

    if (parsed.data.website_url && parsed.data.website_url.trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    const allowed = checkRateLimit(`sell_truck:${ip}`, 10, 10 * 60_000);
    if (!allowed) {
      return NextResponse.json({ error: "Rate limit exceeded. Slow down." }, { status: 429 });
    }

    const idemKey = req.headers.get("idempotency-key");
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/trucks-for-sale/sell");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }

    const d = parsed.data;
    const db = getDb();
    const srcPage = d.sourcePage?.trim() || "/trucks-for-sale";
    const title = `${d.year} ${d.make.trim()} ${d.model.trim()}`;
    const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = `${baseSlug || "seller-truck"}-${Math.floor(1000 + Math.random() * 8999)}`;

    // Stage an unpublished pending listing in truck_listings so Admin Truck Listings immediately shows seller inventory awaiting review,
    // without exposing unreviewed visitor submissions directly on the live public catalog.
    const listingInsert = db.prepare(`
      INSERT INTO truck_listings (
        slug, title, make, model, year, mileage, engine, transmission, fuel_type,
        location, price_usd, vin, description, photos_json, status, featured, published,
        seller_name, seller_phone, seller_email, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', 'pending', 0, 0, ?, ?, ?, 'visitor_submission')
    `).run(
      slug,
      title,
      d.make.trim(),
      d.model.trim(),
      d.year,
      d.mileage,
      d.engine?.trim() || "TBD — Seller Inspection Pending",
      d.transmission?.trim() || "TBD — Seller Inspection Pending",
      d.fuelType?.trim() || "Diesel",
      d.location.trim(),
      d.askingPriceUsd,
      d.vin?.trim() || null,
      `[Seller Submission via ${srcPage}] ${d.conditionNotes.trim()}`,
      d.sellerName.trim(),
      d.sellerPhone.trim(),
      d.sellerEmail.trim()
    );

    const linkedListingId = Number(listingInsert.lastInsertRowid);

    const sellInsert = db.prepare(`
      INSERT INTO truck_sell_requests (
        seller_name, seller_email, seller_phone, company_name,
        make, model, year, mileage, asking_price_usd, location, vin,
        engine, transmission, fuel_type, condition_notes, source_page,
        status, linked_listing_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
    `).run(
      d.sellerName.trim(),
      d.sellerEmail.trim(),
      d.sellerPhone.trim(),
      d.companyName?.trim() || null,
      d.make.trim(),
      d.model.trim(),
      d.year,
      d.mileage,
      d.askingPriceUsd,
      d.location.trim(),
      d.vin?.trim() || null,
      d.engine?.trim() || null,
      d.transmission?.trim() || null,
      d.fuelType?.trim() || "Diesel",
      d.conditionNotes.trim(),
      srcPage,
      linkedListingId
    );

    notifyAdminTelegram(
      `🚛 <b>TRUCK SATIŞ / DEĞERLEME TALEBİ</b>\n<b>Araç:</b> ${escapeTgHtml(title)} ($${d.askingPriceUsd.toLocaleString("en-US")})\n<b>KM / Mil:</b> ${d.mileage.toLocaleString("en-US")} mi · <b>Konum:</b> ${escapeTgHtml(d.location.trim())}\n<b>Satıcı:</b> ${escapeTgHtml(d.sellerName.trim())}${d.companyName ? ` (${escapeTgHtml(d.companyName.trim())})` : ""}\n<b>Tel:</b> ${escapeTgHtml(d.sellerPhone.trim())} · <b>E-posta:</b> ${escapeTgHtml(d.sellerEmail.trim())}\n<b>Durum Notu:</b> ${escapeTgHtml(d.conditionNotes.trim().slice(0, 260))}\n<b>CRM & Taslak İlan #:</b> Pending #${linkedListingId}`,
      [[{ text: "📊 CRM Raporu PDF", callback_data: "adm:pdf:leads" }]]
    );

    try {
      db.prepare("INSERT INTO analytics_events (event_type, path, metadata_json, ip_hash) VALUES (?, ?, ?, ?)").run(
        "truck_sell_submitted",
        srcPage,
        JSON.stringify({ make: d.make.trim(), model: d.model.trim(), year: d.year, linkedListingId, crmCategory: "truck_sell_request" }),
        hashToken(ip)
      );
    } catch {
      // non-fatal
    }

    const out = {
      ok: true,
      id: Number(sellInsert.lastInsertRowid),
      linkedListingId,
      crmCategory: "truck_sell_request",
    };
    saveIdempotencyResult(idemKey, "POST:/api/trucks-for-sale/sell", 201, out);
    return NextResponse.json(out, { status: 201 });
  });
}
