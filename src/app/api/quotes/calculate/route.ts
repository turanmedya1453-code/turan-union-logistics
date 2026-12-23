import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { calculateFreightQuote, type PricingRuleConfig } from "@/lib/pricing";
import {
  getSessionFromRequest,
  getClientIp,
  getStoredIdempotency,
  saveIdempotencyResult,
} from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { escapeTgHtml, notifyAdminTelegram } from "@/lib/telegram-config";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const calcSchema = z.object({
  origin: z.string().min(2).max(120),
  destination: z.string().min(2).max(120),
  distanceMiles: z.coerce.number().min(50).max(10000),
  weightLbs: z.coerce.number().min(100).max(48000),
  dimensions: z.string().max(100).optional().default("Standard 48x40 in pallets"),
  equipmentType: z.enum(["dry_van", "reefer", "flatbed", "ltl_pallet", "sprinter"]),
  cargoType: z.enum(["general", "refrigerated", "hazmat", "high_value", "oversized"]),
  urgency: z.enum(["standard", "express", "priority"]),
  saveQuote: z.boolean().optional().default(false),
  contactName: z.string().max(100).optional(),
  contactEmail: z.string().email().optional().or(z.literal("")),
  contactPhone: z.string().max(40).optional(),
  contactCompany: z.string().max(120).optional(),
  notes: z.string().max(1500).optional(),
  sourcePage: z.string().max(120).optional().default("/quote"),
});

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/quotes/calculate", req, async () => {
    ensureSeeded();
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 90 });
    if (guardErr) return guardErr;
    const db = getDb();
    const rules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get() as unknown as PricingRuleConfig;
    return NextResponse.json({ rules });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/quotes/calculate", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody(req, 32_768);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 35, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const parsed = calcSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input." }, { status: 400 });
    }

    const idemKey = parsed.data.saveQuote ? req.headers.get("idempotency-key") : null;
    if (idemKey) {
      const cached = getStoredIdempotency(idemKey, "POST:/api/quotes/calculate");
      if (cached) return NextResponse.json(cached.payload, { status: cached.statusCode });
    }

    const db = getDb();
    const rules = db.prepare("SELECT * FROM pricing_rules WHERE rule_key = 'default_north_america'").get() as unknown as PricingRuleConfig;
    const result = calculateFreightQuote(parsed.data, rules);

    let savedQuoteNumber: string | null = null;
    if (parsed.data.saveQuote) {
      if (!parsed.data.contactName || !parsed.data.contactEmail) {
        return NextResponse.json({ error: "Contact name and valid email are required to save a formal quotation." }, { status: 400 });
      }

      const session = getSessionFromRequest(req);
      let customerId: number | null = null;
      if (session?.role === "customer") {
        const cust = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(session.uid) as { id: number } | undefined;
        customerId = cust?.id ?? null;
      }

      savedQuoteNumber = `QT-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const srcPage = parsed.data.sourcePage?.trim() || "/quote";
      const qInsert = db.prepare(`
        INSERT INTO quotes (
          quote_number, customer_id, contact_name, contact_email, contact_phone, contact_company,
          origin, destination, service_tier, equipment_type, cargo_type,
          weight_lbs, distance_miles, dimensions, estimated_cost, co2_kg, source_page, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')
      `).run(
        savedQuoteNumber,
        customerId,
        parsed.data.contactName.trim(),
        parsed.data.contactEmail.trim(),
        parsed.data.contactPhone?.trim() || null,
        parsed.data.contactCompany?.trim() || null,
        parsed.data.origin.trim(),
        parsed.data.destination.trim(),
        parsed.data.urgency,
        parsed.data.equipmentType,
        parsed.data.cargoType,
        Math.round(parsed.data.weightLbs),
        Math.round(parsed.data.distanceMiles),
        parsed.data.dimensions || "Standard",
        result.selected.estimatedCost,
        result.selected.co2Kg,
        srcPage,
        parsed.data.notes?.trim() || null
      );

      notifyAdminTelegram(
        `💰 <b>YENİ NAVLUN TEKLİFİ: ${escapeTgHtml(savedQuoteNumber)}</b>\n<b>Müşteri:</b> ${escapeTgHtml(parsed.data.contactName.trim())}${parsed.data.contactCompany ? ` (${escapeTgHtml(parsed.data.contactCompany.trim())})` : ""}\n<b>Telefon:</b> ${escapeTgHtml(parsed.data.contactPhone?.trim() || "—")}\n<b>E-posta:</b> ${escapeTgHtml(parsed.data.contactEmail.trim())}\n<b>Rota:</b> ${escapeTgHtml(parsed.data.origin.trim())} → ${escapeTgHtml(parsed.data.destination.trim())}\n<b>Detay:</b> ${parsed.data.urgency.toUpperCase()} · ${Math.round(parsed.data.weightLbs).toLocaleString("en-US")} lbs · ${Math.round(parsed.data.distanceMiles)} mi\n<b>Tahmini Tutar:</b> <b>$${result.selected.estimatedCost.toFixed(2)}</b>\n<b>Kaynak:</b> ${escapeTgHtml(srcPage)}`,
        [[{ text: `✅ Onayla: ${savedQuoteNumber}`, callback_data: `adm:approve_quote:${Number(qInsert.lastInsertRowid)}` }, { text: "📄 Teklifler PDF", callback_data: "adm:pdf:quotes" }]]
      );

      try {
        db.prepare("INSERT INTO analytics_events (event_type, path, metadata_json, ip_hash) VALUES (?, ?, ?, ?)").run(
          "quote_submitted",
          srcPage,
          JSON.stringify({ quoteNumber: savedQuoteNumber, tier: parsed.data.urgency, crmCategory: "quote_request" }),
          hashToken(getClientIp(req))
        );
      } catch {
        // non-fatal
      }
    }

    const responseBody = {
      ...result,
      savedQuoteNumber,
    };
    if (idemKey) {
      saveIdempotencyResult(idemKey, "POST:/api/quotes/calculate", 200, responseBody);
    }

    return NextResponse.json(responseBody);
  });
}
