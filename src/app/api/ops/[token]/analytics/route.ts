import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  getSessionFromRequest,
  verifyEncryptedAdminRouteToken,
} from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { buildLiveAnalyticsSnapshot, normalizeUtcIso, repairUnknownGeoSessions } from "@/lib/analytics-server";
import { withApiHandler } from "@/lib/api-handler";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  return withApiHandler("GET /api/ops/[token]/analytics", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 240, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  if (!verifyEncryptedAdminRouteToken(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Super Admin privileges strictly required for analytics." }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const detailSessionId = sp.get("sessionId")?.trim();
  if (detailSessionId) {
    const db = getDb();
    const events = (
      db
        .prepare("SELECT * FROM visitor_events WHERE session_id = ? ORDER BY id DESC LIMIT 100")
        .all(detailSessionId) as Array<Record<string, unknown>>
    ).map((ev) => ({
      ...ev,
      created_at: normalizeUtcIso(ev.created_at) || String(ev.created_at),
    }));
    return NextResponse.json({ sessionId: detailSessionId, events });
  }

  await repairUnknownGeoSessions();

  const snapshot = buildLiveAnalyticsSnapshot({
    country: sp.get("country") || undefined,
    page: sp.get("page") || undefined,
    device: sp.get("device") || undefined,
    activeOnly: sp.get("activeOnly") === "1",
    dateFrom: sp.get("dateFrom") || undefined,
    dateTo: sp.get("dateTo") || undefined,
  });

  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
  });
}
