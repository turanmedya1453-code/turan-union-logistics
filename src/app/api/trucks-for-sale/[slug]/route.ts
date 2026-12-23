import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { enforceApiSecurityGuard } from "@/lib/security";
import { getPublishedTruckBySlug, queryTruckListings } from "@/lib/truck-listings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  ensureSeeded();
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120 });
  if (guardErr) return guardErr;

  const { slug } = await context.params;
  const listing = getPublishedTruckBySlug(slug);
  if (!listing) {
    return NextResponse.json({ error: "Truck listing not found" }, { status: 404 });
  }

  const related = queryTruckListings({ includeUnpublished: false })
    .filter((item) => item.id !== listing.id && item.status === "active")
    .slice(0, 3);

  return NextResponse.json({ listing, related });
}
