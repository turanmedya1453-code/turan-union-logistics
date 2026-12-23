import { getDb } from "@/lib/db";

export type TruckListingStatus = "active" | "sold" | "pending";

export interface TruckListing {
  id: number;
  slug: string;
  title: string;
  make: string;
  model: string;
  year: number;
  mileage: number;
  engine: string;
  transmission: string;
  fuel_type: string;
  location: string;
  price_usd: number;
  vin: string | null;
  sleeper_type: string | null;
  axle_config: string | null;
  horsepower: number | null;
  exterior_color: string | null;
  description: string;
  photos: string[];
  status: TruckListingStatus;
  featured: boolean;
  published: boolean;
  seller_name: string;
  seller_phone: string;
  seller_email: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TruckListingFilters {
  q?: string;
  make?: string;
  model?: string;
  location?: string;
  fuelType?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  featuredOnly?: boolean;
  sort?: "featured" | "price_asc" | "price_desc" | "year_desc" | "mileage_asc" | "newest";
  includeUnpublished?: boolean;
}

export function isValidPhotoUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  if (clean.startsWith("/images/")) return /^\/images\/[a-zA-Z0-9._-]+$/.test(clean);
  if (clean.startsWith("/api/uploads/trucks/")) return /^\/api\/uploads\/trucks\/[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i.test(clean);
  if (clean.startsWith("data:image/")) {
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(clean) && clean.length <= 2_500_000;
  }
  return false;
}

export function mapTruckListingRow(row: Record<string, unknown>): TruckListing {
  let photos: string[] = [];
  try {
    const parsed = JSON.parse(String(row.photos_json || "[]"));
    if (Array.isArray(parsed)) {
      photos = parsed.filter((p): p is string => typeof p === "string" && isValidPhotoUrl(p));
    }
  } catch {
    photos = [];
  }

  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    make: String(row.make),
    model: String(row.model),
    year: Number(row.year),
    mileage: Number(row.mileage),
    engine: String(row.engine),
    transmission: String(row.transmission),
    fuel_type: String(row.fuel_type),
    location: String(row.location),
    price_usd: Number(row.price_usd),
    vin: row.vin ? String(row.vin) : null,
    sleeper_type: row.sleeper_type ? String(row.sleeper_type) : null,
    axle_config: row.axle_config ? String(row.axle_config) : null,
    horsepower: row.horsepower !== null && row.horsepower !== undefined ? Number(row.horsepower) : null,
    exterior_color: row.exterior_color ? String(row.exterior_color) : null,
    description: String(row.description),
    photos,
    status: (String(row.status) as TruckListingStatus) || "active",
    featured: Number(row.featured) === 1,
    published: Number(row.published) === 1,
    seller_name: String(row.seller_name || "Turan Union Fleet Sales Desk"),
    seller_phone: String(row.seller_phone || "+1 (571) 622-6216"),
    seller_email: String(row.seller_email || "Turanunion.logisticsinc@gmail.com"),
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function queryTruckListings(filters: TruckListingFilters = {}): TruckListing[] {
  const db = getDb();
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (!filters.includeUnpublished) {
    where.push("published = 1");
  }
  if (filters.q && filters.q.trim()) {
    const like = `%${filters.q.trim()}%`;
    where.push("(lower(title) LIKE lower(?) OR lower(make) LIKE lower(?) OR lower(model) LIKE lower(?) OR lower(engine) LIKE lower(?) OR lower(location) LIKE lower(?) OR lower(description) LIKE lower(?) OR lower(COALESCE(vin, '')) LIKE lower(?))");
    params.push(like, like, like, like, like, like, like);
  }
  if (filters.make && filters.make.trim()) {
    where.push("lower(make) = lower(?)");
    params.push(filters.make.trim());
  }
  if (filters.model && filters.model.trim()) {
    where.push("lower(model) LIKE lower(?)");
    params.push(`%${filters.model.trim()}%`);
  }
  if (filters.location && filters.location.trim()) {
    where.push("lower(location) LIKE lower(?)");
    params.push(`%${filters.location.trim()}%`);
  }
  if (filters.fuelType && filters.fuelType.trim()) {
    where.push("lower(fuel_type) = lower(?)");
    params.push(filters.fuelType.trim());
  }
  if (filters.status && ["active", "sold", "pending"].includes(filters.status)) {
    where.push("status = ?");
    params.push(filters.status);
  }
  if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice) && filters.minPrice > 0) {
    where.push("price_usd >= ?");
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    where.push("price_usd <= ?");
    params.push(filters.maxPrice);
  }
  if (typeof filters.minYear === "number" && Number.isFinite(filters.minYear) && filters.minYear > 1980) {
    where.push("year >= ?");
    params.push(filters.minYear);
  }
  if (typeof filters.maxYear === "number" && Number.isFinite(filters.maxYear) && filters.maxYear > 1980) {
    where.push("year <= ?");
    params.push(filters.maxYear);
  }
  if (filters.featuredOnly) {
    where.push("featured = 1");
  }

  let orderBy = "featured DESC, CASE status WHEN 'active' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END ASC, id DESC";
  if (filters.sort === "price_asc") orderBy = "price_usd ASC, id DESC";
  else if (filters.sort === "price_desc") orderBy = "price_usd DESC, id DESC";
  else if (filters.sort === "year_desc") orderBy = "year DESC, id DESC";
  else if (filters.sort === "mileage_asc") orderBy = "mileage ASC, id DESC";
  else if (filters.sort === "newest") orderBy = "id DESC";

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM truck_listings ${whereSql} ORDER BY ${orderBy}`)
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map(mapTruckListingRow);
}

export function getTruckListingFacets(includeUnpublished = false) {
  const db = getDb();
  const whereSql = includeUnpublished ? "" : "WHERE published = 1";
  const rows = db
    .prepare(`SELECT DISTINCT make, model, location, fuel_type, year, price_usd FROM truck_listings ${whereSql}`)
    .all() as Array<{ make: string; model: string; location: string; fuel_type: string; year: number; price_usd: number }>;

  const makes = Array.from(new Set(rows.map((r) => r.make))).sort();
  const models = Array.from(new Set(rows.map((r) => r.model))).sort();
  const locations = Array.from(new Set(rows.map((r) => r.location))).sort();
  const fuelTypes = Array.from(new Set(rows.map((r) => r.fuel_type))).sort();

  return { makes, models, locations, fuelTypes };
}

export function getPublishedTruckBySlug(slugOrId: string): TruckListing | null {
  const db = getDb();
  const numericId = /^\d+$/.test(slugOrId) ? Number(slugOrId) : -1;
  const row = db
    .prepare("SELECT * FROM truck_listings WHERE (slug = ? OR id = ?) AND published = 1 LIMIT 1")
    .get(slugOrId, numericId) as Record<string, unknown> | undefined;

  return row ? mapTruckListingRow(row) : null;
}
