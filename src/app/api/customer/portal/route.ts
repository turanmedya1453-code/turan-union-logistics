import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getClientIp, getSessionFromRequest, hasRole, recordAuditLog } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/customer/portal", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120 });
    if (guardErr) return guardErr;
    const session = getSessionFromRequest(req);
  if (!hasRole(session, ["customer"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const customer = db.prepare("SELECT * FROM customers WHERE user_id = ?").get(session!.uid) as
    | { id: number; company_name: string; account_code: string; billing_address: string | null; credit_limit: number; primary_contact: string }
    | undefined;

  if (!customer) {
    return NextResponse.json({ error: "Customer profile not found" }, { status: 404 });
  }

  const shipments = db
    .prepare(`
      SELECT s.*, u.name as driver_name, t.unit_number as truck_unit
      FROM shipments s
      LEFT JOIN drivers d ON s.driver_id = d.id
      LEFT JOIN users u ON d.user_id = u.id
      LEFT JOIN trucks t ON s.truck_id = t.id
      WHERE s.customer_id = ?
      ORDER BY s.id DESC
    `)
    .all(customer.id) as Array<Record<string, unknown>>;

  const quotes = db.prepare("SELECT * FROM quotes WHERE customer_id = ? ORDER BY id DESC").all(customer.id);
  const invoices = db
    .prepare(`
      SELECT i.*, s.tracking_number
      FROM invoices i
      LEFT JOIN shipments s ON i.shipment_id = s.id
      WHERE i.customer_id = ?
      ORDER BY i.id DESC
    `)
    .all(customer.id);
  const documents = db
    .prepare("SELECT id, shipment_id, doc_type, title, file_name, mime_type, uploaded_by, created_at FROM documents WHERE customer_id = ? ORDER BY id DESC")
    .all(customer.id);

  // Delivery Performance metrics computed from customer's real shipments in DB
  const totalShipments = shipments.length;
  const deliveredShipments = shipments.filter((s) => s.status === "Delivered");
  const activeShipments = shipments.filter((s) => s.status !== "Delivered");
  const onTimeCount = deliveredShipments.filter((s) => {
    if (!s.actual_delivery || !s.estimated_delivery) return true;
    return String(s.actual_delivery) <= String(s.estimated_delivery);
  }).length;
  const deliverySuccessRate = deliveredShipments.length > 0 ? Math.round((onTimeCount / deliveredShipments.length) * 100) : 100;
  const avgDistance =
    totalShipments > 0 ? Math.round(shipments.reduce((acc, s) => acc + Number(s.distance_miles || 0), 0) / totalShipments) : 0;

  return NextResponse.json({
    customer,
    shipments,
    quotes,
    invoices,
    documents,
    performance: {
      totalShipments,
      activeCount: activeShipments.length,
      deliveredCount: deliveredShipments.length,
      deliverySuccessRate,
      avgDistanceMiles: avgDistance,
    },
    notifications: [
      ...activeShipments.slice(0, 3).map((s) => ({
        id: `ship-${s.id}`,
        title: `${s.tracking_number}: ${s.status}`,
        detail: `Current waypoint: ${s.current_location}`,
        timestamp: s.updated_at,
      })),
    ],
  });
  });
}

const uploadDocSchema = z.object({
  docType: z.enum(["BOL", "POD", "Invoice", "Customs", "Insurance"]),
  title: z.string().min(3).max(120),
  fileName: z.string().min(3).max(120),
  mimeType: z.string().max(80).default("application/pdf"),
  contentBase64: z.string().min(4).max(2_000_000),
  shipmentId: z.coerce.number().optional().nullable(),
});

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/customer/portal", req, async () => {
    const bounded = await readBoundedJsonBody(req, 3_000_000);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 30, inspectBodyText: bounded.rawText.slice(0, 8192) });
    if (guardErr) return guardErr;

    const session = getSessionFromRequest(req);
    if (!hasRole(session, ["customer"])) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = uploadDocSchema.safeParse(bounded.data);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid document upload." }, { status: 400 });
  }

  const db = getDb();
  const customer = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(session!.uid) as { id: number } | undefined;
  if (!customer) {
    return NextResponse.json({ error: "Customer profile missing" }, { status: 404 });
  }

  const res = db
    .prepare(`
      INSERT INTO documents (customer_id, shipment_id, doc_type, title, file_name, mime_type, content_base64, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      customer.id,
      parsed.data.shipmentId || null,
      parsed.data.docType,
      parsed.data.title.trim(),
      parsed.data.fileName.trim(),
      parsed.data.mimeType,
      parsed.data.contentBase64,
      session!.email
    );

  recordAuditLog({
    actorUserId: session!.uid,
    actorEmail: session!.email,
    action: "CUSTOMER_DOCUMENT_UPLOADED",
    targetType: "document",
    targetId: Number(res.lastInsertRowid),
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) }, { status: 201 });
  });
}
