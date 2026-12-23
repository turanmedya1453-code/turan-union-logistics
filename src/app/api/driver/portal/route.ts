import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getClientIp, getSessionFromRequest, hasRole, recordAuditLog } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/driver/portal", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120 });
    if (guardErr) return guardErr;
    const session = getSessionFromRequest(req);
  if (!hasRole(session, ["driver"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const driver = db
    .prepare(`
      SELECT d.*, t.unit_number, t.make_model, t.equipment_type, t.license_plate
      FROM drivers d
      LEFT JOIN trucks t ON d.truck_id = t.id
      WHERE d.user_id = ?
    `)
    .get(session!.uid) as Record<string, unknown> | undefined;

  if (!driver) {
    return NextResponse.json({ error: "Driver profile not found" }, { status: 404 });
  }

  const deliveries = db
    .prepare(`
      SELECT s.*, c.company_name as customer_company
      FROM shipments s
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE s.driver_id = ?
      ORDER BY CASE WHEN s.status = 'Delivered' THEN 1 ELSE 0 END, s.id DESC
    `)
    .all(driver.id as number);

  const confirmations = db
    .prepare("SELECT id, shipment_id, recipient_name, notes, issue_reported, created_at FROM delivery_confirmations WHERE driver_id = ? ORDER BY id DESC")
    .all(driver.id as number);

  return NextResponse.json({
    driver,
    deliveries,
    confirmations,
  });
  });
}

const driverActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_status"),
    shipmentId: z.coerce.number(),
    status: z.enum(["Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"]),
    location: z.string().min(2).max(160),
    notes: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("submit_pod"),
    shipmentId: z.coerce.number(),
    recipientName: z.string().min(2).max(100),
    signatureDataUrl: z.string().min(20).max(500_000),
    photoDataUrl: z.string().max(2_000_000).optional().nullable(),
    notes: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("report_issue"),
    shipmentId: z.coerce.number(),
    issueText: z.string().min(5).max(500),
    location: z.string().min(2).max(160),
  }),
  z.object({
    action: z.literal("share_location"),
    locationConsent: z.literal(true),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  z.object({
    action: z.literal("revoke_location"),
  }),
]);

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/driver/portal", req, async () => {
    const bounded = await readBoundedJsonBody(req, 3_000_000);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, inspectBodyText: bounded.rawText.slice(0, 8192) });
    if (guardErr) return guardErr;

    const session = getSessionFromRequest(req);
    if (!hasRole(session, ["driver"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = driverActionSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid action payload" }, { status: 400 });
  }

  const db = getDb();
  const driver = db.prepare("SELECT id FROM drivers WHERE user_id = ?").get(session!.uid) as { id: number } | undefined;
  if (!driver) {
    return NextResponse.json({ error: "Driver not found" }, { status: 404 });
  }

  const ip = getClientIp(req);
  const data = parsed.data;

  if (data.action === "share_location") {
    db.prepare("UPDATE drivers SET location_lat = ?, location_lng = ?, location_consent = 1, last_ping_at = datetime('now') WHERE id = ?").run(
      data.lat,
      data.lng,
      driver.id
    );
    recordAuditLog({
      actorUserId: session!.uid,
      actorEmail: session!.email,
      action: "DRIVER_LOCATION_SHARED",
      targetType: "driver",
      targetId: driver.id,
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "revoke_location") {
    db.prepare("UPDATE drivers SET location_consent = 0 WHERE id = ?").run(driver.id);
    return NextResponse.json({ ok: true });
  }

  // Verify shipment belongs to this driver
  const shipment = db
    .prepare("SELECT id, tracking_number, customer_id FROM shipments WHERE id = ? AND driver_id = ?")
    .get(data.shipmentId, driver.id) as { id: number; tracking_number: string; customer_id: number | null } | undefined;
  if (!shipment) {
    return NextResponse.json({ error: "Assigned shipment not found" }, { status: 404 });
  }

  if (data.action === "update_status") {
    const actualDelivery = data.status === "Delivered" ? new Date().toISOString().slice(0, 16).replace("T", " ") : null;
    db.prepare(`
      UPDATE shipments
      SET status = ?, current_location = ?, data_source = 'driver_portal',
          actual_delivery = COALESCE(?, actual_delivery),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(data.status, data.location.trim(), actualDelivery, shipment.id);

    db.prepare(`
      INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(shipment.id, data.status, data.location.trim(), data.notes?.trim() || "Updated by driver mobile portal", session!.email);

    recordAuditLog({
      actorUserId: session!.uid,
      actorEmail: session!.email,
      action: "DRIVER_STATUS_UPDATE",
      targetType: "shipment",
      targetId: shipment.tracking_number,
      details: { status: data.status, location: data.location },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "submit_pod") {
    db.prepare(`
      INSERT INTO delivery_confirmations (shipment_id, driver_id, recipient_name, signature_data_url, photo_data_url, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      shipment.id,
      driver.id,
      data.recipientName.trim(),
      data.signatureDataUrl,
      data.photoDataUrl || null,
      data.notes?.trim() || null
    );

    const nowTs = new Date().toISOString().slice(0, 16).replace("T", " ");
    db.prepare("UPDATE shipments SET status = 'Delivered', actual_delivery = ?, data_source = 'driver_portal', updated_at = datetime('now') WHERE id = ?").run(
      nowTs,
      shipment.id
    );
    db.prepare("INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by) VALUES (?, 'Delivered', 'Consignee Dock', ?, ?)").run(
      shipment.id,
      `Digital POD signed by ${data.recipientName.trim()}`,
      session!.email
    );

    // Also register POD document inside Digital Document Center for customer
    db.prepare(`
      INSERT INTO documents (customer_id, shipment_id, doc_type, title, file_name, mime_type, content_base64, uploaded_by)
      VALUES (?, ?, 'POD', ?, ?, 'text/plain', ?, ?)
    `).run(
      shipment.customer_id,
      shipment.id,
      `Digital POD — ${shipment.tracking_number}`,
      `POD-${shipment.tracking_number}.txt`,
      Buffer.from(
        `TURAN UNION DIGITAL PROOF OF DELIVERY\nTracking: ${shipment.tracking_number}\nRecipient: ${data.recipientName.trim()}\nTimestamp: ${nowTs}\nNotes: ${data.notes || "Signed cleanly"}\n`
      ).toString("base64"),
      session!.email
    );

    recordAuditLog({
      actorUserId: session!.uid,
      actorEmail: session!.email,
      action: "DRIVER_POD_SUBMITTED",
      targetType: "shipment",
      targetId: shipment.tracking_number,
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  if (data.action === "report_issue") {
    db.prepare(`
      INSERT INTO delivery_confirmations (shipment_id, driver_id, recipient_name, issue_reported, notes)
      VALUES (?, ?, 'N/A (Delay/Exception Report)', ?, ?)
    `).run(shipment.id, driver.id, data.issueText.trim(), data.location.trim());

    db.prepare(`
      INSERT INTO shipment_events (shipment_id, status, location, notes, recorded_by)
      VALUES (?, 'In Transit', ?, ?, ?)
    `).run(shipment.id, data.location.trim(), `DELAY/EXCEPTION REPORTED: ${data.issueText.trim()}`, session!.email);

    recordAuditLog({
      actorUserId: session!.uid,
      actorEmail: session!.email,
      action: "DRIVER_ISSUE_REPORTED",
      targetType: "shipment",
      targetId: shipment.tracking_number,
      details: { issue: data.issueText },
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  });
}
