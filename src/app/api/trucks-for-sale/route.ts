import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { enforceApiSecurityGuard } from "@/lib/security";
import { getTruckListingFacets, queryTruckListings, type TruckListingFilters } from "@/lib/truck-listings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  ensureSeeded();
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 120 });
  if (guardErr) return guardErr;

  const sp = req.nextUrl.searchParams;
  const numOrUndef = (key: string) => {
    const raw = sp.get(key);
    if (!raw || !raw.trim()) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const sortRaw = sp.get("sort") || "featured";
  const allowedSorts = ["featured", "price_asc", "price_desc", "year_desc", "mileage_asc", "newest"] as const;
  const sort = allowedSorts.includes(sortRaw as TruckListingFilters["sort"] & string)
    ? (sortRaw as TruckListingFilters["sort"])
    : "featured";

  const listings = queryTruckListings({
    q: sp.get("q") || undefined,
    make: sp.get("make") || undefined,
    model: sp.get("model") || undefined,
    location: sp.get("location") || undefined,
    fuelType: sp.get("fuelType") || undefined,
    status: sp.get("status") || undefined,
    minPrice: numOrUndef("minPrice"),
    maxPrice: numOrUndef("maxPrice"),
    minYear: numOrUndef("minYear"),
    maxYear: numOrUndef("maxYear"),
    featuredOnly: sp.get("featured") === "1",
    sort,
    includeUnpublished: false,
  });

  const facets = getTruckListingFacets(false);
  return NextResponse.json({ listings, facets, total: listings.length });
}

export async function POST() {
  return NextResponse.json({ error: "Unauthorized. Admin authentication required." }, { status: 401 });
}

export async function PUT() {
  return NextResponse.json({ error: "Unauthorized. Admin authentication required." }, { status: 401 });
}

export async function DELETE() {
  return NextResponse.json({ error: "Unauthorized. Admin authentication required." }, { status: 401 });
}
