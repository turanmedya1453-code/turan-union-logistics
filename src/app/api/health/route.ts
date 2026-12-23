import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    ensureSeeded();
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as shipments FROM shipments").get() as { shipments: number };
    const quickCheck = db.prepare("PRAGMA quick_check(1);").get() as { quick_check: string };

    if (quickCheck?.quick_check !== "ok") {
      return NextResponse.json(
        { status: "degraded", database: "integrity_warning", detail: quickCheck?.quick_check },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        shipmentsIndexed: row.shipments,
        integrations: {
          aiAssistant:
            process.env.GEMINI_API_KEY || process.env.AI_API_KEY
              ? "external_api_configured"
              : "turan_trained_ai_engine",
          gpsTelematicsWebhook: "ready (/api/integrations/gps-webhook)",
        },
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("HEALTHCHECK_ERROR:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { status: "unhealthy", database: "unreachable", timestamp: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
