import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionFromRequest, getClientIp } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { enforceApiSecurityGuard } from "@/lib/security";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 90 });
  if (guardErr) return guardErr;
  const trackingNumber = req.nextUrl.searchParams.get("number")?.trim().toUpperCase();
  const db = getDb();

  if (!trackingNumber) {
    // Never expose active customer tracking numbers or dummy sample IDs publicly without lookup
    return NextResponse.json({ samples: [] });
  }

  const shipment = db
    .prepare(`
      SELECT s.*,
        c.user_id as customer_user_id,
        c.company_name as customer_company,
        u_drv.name as driver_name,
        d.phone as driver_phone,
        d.license_state as driver_state,
        t.unit_number as truck_unit,
        t.make_model as truck_model,
        t.equipment_type as truck_equipment
      FROM shipments s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN drivers d ON s.driver_id = d.id
      LEFT JOIN users u_drv ON d.user_id = u_drv.id
      LEFT JOIN trucks t ON s.truck_id = t.id
      WHERE upper(s.tracking_number) = ?
    `)
    .get(trackingNumber) as Record<string, unknown> | undefined;

  // Record tracking lookup analytics
  try {
    db.prepare("INSERT INTO analytics_events (event_type, path, metadata_json, ip_hash) VALUES (?, ?, ?, ?)").run(
      "tracking_lookup",
      "/tracking",
      JSON.stringify({ trackingNumber, found: Boolean(shipment) }),
      hashToken(getClientIp(req))
    );
  } catch {
    // non-fatal
  }

  if (!shipment) {
    return NextResponse.json(
      {
        error: `No shipment found matching tracking number "${trackingNumber}".`,
      },
      { status: 404 }
    );
  }

  const events = db
    .prepare("SELECT id, status, location, notes, lat, lng, created_at FROM shipment_events WHERE shipment_id = ? ORDER BY id ASC")
    .all(shipment.id as number);

  // Only reveal driver & truck specifics if the caller is an authorized admin, dispatcher, assigned driver, or owning customer
  const session = getSessionFromRequest(req);
  const isAuthorized =
    session !== null &&
    (session.role === "admin" ||
      session.role === "dispatcher" ||
      session.role === "driver" ||
      (session.role === "customer" && session.uid === shipment.customer_user_id));

  return NextResponse.json({
    shipment: {
      id: shipment.id,
      trackingNumber: shipment.tracking_number,
      serviceType: shipment.service_type,
      status: shipment.status,
      originCity: shipment.origin_city,
      originState: shipment.origin_state,
      originCountry: shipment.origin_country,
      originLat: shipment.origin_lat,
      originLng: shipment.origin_lng,
      destCity: shipment.dest_city,
      destState: shipment.dest_state,
      destCountry: shipment.dest_country,
      destLat: shipment.dest_lat,
      destLng: shipment.dest_lng,
      currentLocation: shipment.current_location,
      currentLat: shipment.current_lat,
      currentLng: shipment.current_lng,
      weightLbs: shipment.weight_lbs,
      cargoType: shipment.cargo_type,
      distanceMiles: shipment.distance_miles,
      estimatedDelivery: shipment.estimated_delivery,
      actualDelivery: shipment.actual_delivery,
      dataSource: shipment.data_source,
      updatedAt: shipment.updated_at,
      authorizedDetails: isAuthorized
        ? {
            customerCompany: shipment.customer_company,
            driverName: shipment.driver_name,
            driverPhone: shipment.driver_phone,
            truckUnit: shipment.truck_unit,
            truckModel: shipment.truck_model,
            truckEquipment: shipment.truck_equipment,
          }
        : null,
    },
    events,
    isAuthorizedForCarrierDetails: isAuthorized,
  });
}
