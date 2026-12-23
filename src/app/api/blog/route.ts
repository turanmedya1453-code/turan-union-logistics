import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getClientIp } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { enforceApiSecurityGuard } from "@/lib/security";
import { readBoundedJsonBody, withApiHandler } from "@/lib/api-handler";

const blogEventSchema = z.object({
  eventType: z.string().min(1).max(60).default("page_view"),
  path: z.string().min(1).max(120).default("/blog"),
});

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/blog", req, async () => {
    ensureSeeded();
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120 });
    if (guardErr) return guardErr;
    const db = getDb();
    const posts = db
      .prepare("SELECT id, slug, title, category, excerpt, image_url, author, created_at FROM blog_posts WHERE published = 1 ORDER BY id DESC")
      .all();
    return NextResponse.json({ posts });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/blog", req, async () => {
    ensureSeeded();
    const bounded = await readBoundedJsonBody(req, 16_384);
    if (!bounded.ok) return bounded.response;

    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, inspectBodyText: bounded.rawText });
    if (guardErr) return guardErr;

    const parsed = blogEventSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid telemetry event" }, { status: 400 });
    }

    const db = getDb();
    db.prepare("INSERT INTO analytics_events (event_type, path, metadata_json, ip_hash) VALUES (?, ?, ?, ?)").run(
      parsed.data.eventType,
      parsed.data.path,
      null,
      hashToken(getClientIp(req))
    );
    return NextResponse.json({ ok: true });
  });
}
