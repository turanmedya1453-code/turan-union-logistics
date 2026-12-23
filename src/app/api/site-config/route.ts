import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { DEFAULT_SITE_CONFIG, ensureSeeded } from "@/lib/seed";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/site-config", req, async () => {
    ensureSeeded();
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 180 });
    if (guardErr) return guardErr;
    const db = getDb();

  const cfgRow = db.prepare("SELECT value_json FROM site_config WHERE key = 'main'").get() as { value_json: string } | undefined;
  let siteConfig = DEFAULT_SITE_CONFIG;
  if (cfgRow) {
    try {
      const parsed = JSON.parse(cfgRow.value_json);
      siteConfig = {
        ...DEFAULT_SITE_CONFIG,
        ...parsed,
        logoUrl: parsed.logoUrl || DEFAULT_SITE_CONFIG.logoUrl,
      };
    } catch {
      siteConfig = DEFAULT_SITE_CONFIG;
    }
  }

  const services = db
    .prepare("SELECT * FROM managed_services WHERE active = 1 ORDER BY sort_order ASC, id ASC")
    .all()
    .map((s: Record<string, unknown>) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      shortTitle: s.short_title,
      tagline: s.tagline,
      description: s.description,
      image: s.image,
      sla: s.sla,
      capacity: s.capacity,
      coverage: s.coverage,
      idealFor: JSON.parse(String(s.ideal_for_json || "[]")),
      features: JSON.parse(String(s.features_json || "[]")),
      equipment: JSON.parse(String(s.equipment_json || "[]")),
    }));

  const campaigns = db.prepare("SELECT * FROM campaigns WHERE active = 1 ORDER BY id DESC").all();
  const customPages = db
    .prepare("SELECT id, slug, title, subtitle, hero_image, show_in_nav FROM custom_pages WHERE published = 1 ORDER BY id DESC")
    .all();

  return NextResponse.json({ siteConfig, services, campaigns, customPages });
  });
}
