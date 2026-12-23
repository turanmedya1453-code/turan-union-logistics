import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSecrets, timingSafeEqualHex } from "@/lib/crypto";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const webhookSchema = z.object({
  trackingNumber: z.string().min(4),
  status: z.enum(["Pending", "Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"]).optional(),
  location: z.string().min(2).max(160),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  notes: z.string().max(300).optional(),
  provider: z.string().max(60).default("external-eld-api"),
});

/**
 * Production-ready GPS / Carrier ELD Telematics Webhook.
 * Requires Bearer token matching GPS_WEBHOOK_SECRET in env/runtime keys.
 */
export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/integrations/gps-webhook", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody(req, 16_384);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const expected = getSecrets().gpsWebhookSecret;

    const h1 = crypto.createHash("sha256").update(token).digest("hex");
    const h2 = crypto.createHash("sha256").update(expected).digest("hex");
    if (!token || !timingSafeEqualHex(h1, h2)) {
      return NextResponse.json({ error: "Invalid carrier webhook credentials." }, { status: 401 });
    }

    const parsed = webhookSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid telemetry payload" }, { status: 400 });
    }

    const db = getDb();
    const shipment = db
      .prepare("SELECT id, status FROM shipments WHERE upper(tracking_number) = upper(?)")
      .get(parsed.data.trackingNumber) as { id: number; status: string } | undefined;

    if (!shipment) {
      return NextResponse.json({ error: "Shipment tracking number not found." }, { status: 404 });
    }

    const nextStatus = parsed.data.status || shipment.status;
    db.prepare(`
      UPDATE shipments
      SET status = ?, current_location = ?, current_lat = ?, current_lng = ?,
          data_source = 'live_eld_api', updated_at = datetime('now')
      WHERE id = ?
    `).run(nextStatus, parsed.data.location, parsed.data.lat, parsed.data.lng, shipment.id);

    db.prepare(`
      INSERT INTO shipment_events (shipment_id, status, location, notes, lat, lng, recorded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      shipment.id,
      nextStatus,
      parsed.data.location,
      parsed.data.notes || `Telematics ping via ${parsed.data.provider}`,
      parsed.data.lat,
      parsed.data.lng,
      parsed.data.provider
    );

    return NextResponse.json({ ok: true, trackingNumber: parsed.data.trackingNumber, dataSource: "live_eld_api" });
  });
}
