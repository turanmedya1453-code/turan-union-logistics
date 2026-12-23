import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getDb } from "@/lib/db";

export interface GeoInfo {
  country: string;
  city: string;
  region: string | null;
  isp: string | null;
  approxLat: number | null;
  approxLng: number | null;
  geoSource: string;
}

export interface AnalyticsFilterParams {
  country?: string;
  page?: string;
  device?: string;
  activeOnly?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

type SubscriberFn = (event: { type: string; ts: string }) => void;

declare global {
  // eslint-disable-next-line no-var
  var __turanAnalyticsSubs: Set<SubscriberFn> | undefined;
  // eslint-disable-next-line no-var
  var __turanGeoCache: Map<string, { data: GeoInfo; expiresAt: number }> | undefined;
  // eslint-disable-next-line no-var
  var __turanWanCache: { ip: string; ipVersion: "IPv4" | "IPv6"; geo: GeoInfo; expiresAt: number } | undefined;
}

function getSubscribers(): Set<SubscriberFn> {
  if (!globalThis.__turanAnalyticsSubs) {
    globalThis.__turanAnalyticsSubs = new Set<SubscriberFn>();
  }
  return globalThis.__turanAnalyticsSubs;
}

export function subscribeAnalytics(fn: SubscriberFn): () => void {
  const subs = getSubscribers();
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

export function publishAnalyticsUpdate(type: string): void {
  const payload = { type, ts: new Date().toISOString() };
  for (const fn of getSubscribers()) {
    try {
      fn(payload);
    } catch {
      // ignore closed stream
    }
  }
}

const BOT_UA_PATTERN =
  /\b(googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|yandex\.com\/bots|sogou|exabot|facebot|ia_archiver|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|applebot|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|uptime|pingdom|statuscake|scrapy|curl\/|wget\/|python-requests|python-urllib|go-http-client|libwww-perl|java\/\d)\b/i;

export function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 8) return true;
  return BOT_UA_PATTERN.test(ua);
}

export function extractClientIpInfo(req: NextRequest): {
  ip: string;
  ipVersion: "IPv4" | "IPv6";
  isPrivate: boolean;
  isLoopback: boolean;
} {
  const candidates = [
    req.headers.get("cf-connecting-ip"),
    req.headers.get("true-client-ip"),
    req.headers.get("x-client-ip"),
    req.headers.get("fly-client-ip"),
    req.headers.get("fastly-client-ip"),
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0],
    req.headers.get("x-forwarded-for")?.split(",")[0],
    req.headers.get("x-real-ip"),
  ]
    .map((v) => v?.trim() || "")
    .filter(Boolean);

  let rawIp = candidates[0] || "127.0.0.1";
  if (rawIp.startsWith("::ffff:")) {
    rawIp = rawIp.slice(7);
  }
  if (rawIp.includes(":") && !rawIp.includes("::") && rawIp.split(":").length === 2 && /^\d+\.\d+\.\d+\.\d+:\d+$/.test(rawIp)) {
    rawIp = rawIp.split(":")[0];
  }

  const isV6 = rawIp.includes(":");
  const ipVersion: "IPv4" | "IPv6" = isV6 ? "IPv6" : "IPv4";
  const isLoopback = rawIp === "::1" || rawIp === "127.0.0.1";
  const isPrivate =
    isLoopback ||
    rawIp.startsWith("10.") ||
    rawIp.startsWith("192.168.") ||
    rawIp.startsWith("fc") ||
    rawIp.startsWith("fd") ||
    rawIp.startsWith("fe80:") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(rawIp);

  return { ip: rawIp, ipVersion, isPrivate, isLoopback };
}

export function parseDetailedUserAgent(ua: string): {
  deviceType: "Mobile" | "Tablet" | "Desktop";
  browser: string;
  browserVersion: string;
  os: string;
} {
  const lower = ua.toLowerCase();

  let deviceType: "Mobile" | "Tablet" | "Desktop" = "Desktop";
  if (/ipad|tablet|playbook|silk|kindle|(android(?!.*mobile))/i.test(ua)) {
    deviceType = "Tablet";
  } else if (/mobile|iphone|ipod|blackberry|opera mini|iemobile|android.*mobile/i.test(ua)) {
    deviceType = "Mobile";
  }

  let browser = "Other";
  let browserVersion = "—";
  const edgeMatch = ua.match(/Edg(?:e|A|iOS)?\/([\d.]+)/);
  const oprMatch = ua.match(/(?:OPR|Opera)\/([\d.]+)/);
  const samsungMatch = ua.match(/SamsungBrowser\/([\d.]+)/);
  const chromeMatch = ua.match(/(?:Chrome|CriOS)\/([\d.]+)/);
  const firefoxMatch = ua.match(/(?:Firefox|FxiOS)\/([\d.]+)/);
  const safariMatch = ua.match(/Version\/([\d.]+).*Safari/);

  if (edgeMatch) {
    browser = "Microsoft Edge";
    browserVersion = edgeMatch[1];
  } else if (oprMatch) {
    browser = "Opera";
    browserVersion = oprMatch[1];
  } else if (samsungMatch) {
    browser = "Samsung Internet";
    browserVersion = samsungMatch[1];
  } else if (chromeMatch && !lower.includes("edg")) {
    browser = "Google Chrome";
    browserVersion = chromeMatch[1];
  } else if (firefoxMatch) {
    browser = "Mozilla Firefox";
    browserVersion = firefoxMatch[1];
  } else if (safariMatch) {
    browser = "Safari";
    browserVersion = safariMatch[1];
  }

  let os = "Other";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10/11";
  else if (/Windows NT 6\./i.test(ua)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(ua)) {
    const m = ua.match(/OS ([\d_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, ".")}` : "iOS";
  } else if (/Android/i.test(ua)) {
    const m = ua.match(/Android ([\d.]+)/);
    os = m ? `Android ${m[1]}` : "Android";
  } else if (/Mac OS X/i.test(ua)) {
    const m = ua.match(/Mac OS X ([\d_]+)/);
    os = m ? `macOS ${m[1].replace(/_/g, ".")}` : "macOS";
  } else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return { deviceType, browser, browserVersion, os };
}

const TIMEZONE_TO_LOCATION: Record<string, { country: string; region: string; city: string }> = {
  "Asia/Tashkent": { country: "Uzbekistan", region: "Tashkent", city: "Tashkent" },
  "Asia/Samarkand": { country: "Uzbekistan", region: "Samarkand", city: "Samarkand" },
  "Europe/Istanbul": { country: "Turkey", region: "Istanbul", city: "Istanbul" },
  "Asia/Istanbul": { country: "Turkey", region: "Istanbul", city: "Istanbul" },
  "Europe/Moscow": { country: "Russia", region: "Moscow", city: "Moscow" },
  "America/Chicago": { country: "United States", region: "Illinois", city: "Chicago" },
  "America/New_York": { country: "United States", region: "New York", city: "New York City" },
  "America/Los_Angeles": { country: "United States", region: "California", city: "Los Angeles" },
  "America/Denver": { country: "United States", region: "Colorado", city: "Denver" },
  "America/Toronto": { country: "Canada", region: "Ontario", city: "Toronto" },
  "America/Mexico_City": { country: "Mexico", region: "Mexico City", city: "Mexico City" },
  "Europe/London": { country: "United Kingdom", region: "England", city: "London" },
  "Europe/Berlin": { country: "Germany", region: "Berlin", city: "Berlin" },
  "Asia/Almaty": { country: "Kazakhstan", region: "Almaty", city: "Almaty" },
  "Asia/Baku": { country: "Azerbaijan", region: "Baku", city: "Baku" },
};

function getGeoCache() {
  if (!globalThis.__turanGeoCache) {
    globalThis.__turanGeoCache = new Map();
  }
  return globalThis.__turanGeoCache;
}

function countryCodeToEnglish(code: string): string {
  try {
    const clean = code.trim().toUpperCase();
    if (clean.length === 2) {
      const dn = new Intl.DisplayNames(["en"], { type: "region" });
      return dn.of(clean) || clean;
    }
  } catch {
    // ignore
  }
  return code;
}

async function queryVerifiedDualGeo(targetIp?: string, timezone?: string): Promise<{
  ip: string;
  ipVersion: "IPv4" | "IPv6";
  geo: GeoInfo;
} | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1100);

  const ipwhoisUrl = targetIp ? `https://ipwho.is/${encodeURIComponent(targetIp)}` : "https://ipwho.is/";
  const ipinfoUrl = targetIp ? `https://ipinfo.io/${encodeURIComponent(targetIp)}/json` : "https://ipinfo.io/json";

  const [whoisRes, infoRes] = await Promise.allSettled([
    fetch(ipwhoisUrl, { signal: controller.signal }).then((r) => (r.ok ? r.json() : null)),
    fetch(ipinfoUrl, { signal: controller.signal }).then((r) => (r.ok ? r.json() : null)),
  ]);
  clearTimeout(timer);

  const w = whoisRes.status === "fulfilled" ? (whoisRes.value as Record<string, unknown> | null) : null;
  const inf = infoRes.status === "fulfilled" ? (infoRes.value as Record<string, unknown> | null) : null;

  const wOk = Boolean(w && w.success === true && typeof w.country === "string");
  const infOk = Boolean(inf && typeof inf.city === "string" && typeof inf.country === "string");

  if (!wOk && !infOk) return null;

  const resolvedIp = String((wOk ? w?.ip : inf?.ip) || targetIp || "127.0.0.1");
  const ipVersion: "IPv4" | "IPv6" = resolvedIp.includes(":") ? "IPv6" : "IPv4";

  const wCountry = wOk ? String(w?.country) : "";
  const infCountry = infOk ? countryCodeToEnglish(String(inf?.country)) : "";
  const country = wCountry || infCountry || "Unknown";

  const wCity = wOk ? String(w?.city || "") : "";
  const infCity = infOk ? String(inf?.city || "") : "";
  const wRegion = wOk ? String(w?.region || wCity || "") : "";
  const infRegion = infOk ? String(inf?.region || infCity || "") : "";

  let chosenCity = infCity || wCity || "Unknown";
  let chosenRegion = infRegion || wRegion || null;

  // Cross-check timezone hint if providers disagree
  if (wCity && infCity && wCity.toLowerCase() !== infCity.toLowerCase() && timezone?.includes("/")) {
    const tzCity = timezone.split("/").pop()?.replace(/_/g, " ").toLowerCase() || "";
    if (tzCity && wCity.toLowerCase().includes(tzCity)) {
      chosenCity = wCity;
      chosenRegion = wRegion || chosenRegion;
    } else if (tzCity && infCity.toLowerCase().includes(tzCity)) {
      chosenCity = infCity;
      chosenRegion = infRegion || chosenRegion;
    }
  }

  const wConn = wOk && typeof w?.connection === "object" && w?.connection ? (w.connection as Record<string, unknown>) : null;
  const ispRaw = String(wConn?.isp || wConn?.org || inf?.org || "").replace(/^AS\d+\s+/, "").trim() || null;

  let approxLat: number | null = wOk && typeof w?.latitude === "number" ? Number(w.latitude) : null;
  let approxLng: number | null = wOk && typeof w?.longitude === "number" ? Number(w.longitude) : null;
  if ((approxLat === null || approxLng === null) && infOk && typeof inf?.loc === "string") {
    const [la, ln] = String(inf.loc).split(",");
    if (la && ln) {
      approxLat = Number(la);
      approxLng = Number(ln);
    }
  }

  return {
    ip: resolvedIp,
    ipVersion,
    geo: {
      country,
      city: chosenCity,
      region: chosenRegion,
      isp: ispRaw,
      approxLat,
      approxLng,
      geoSource: wOk && infOk ? "verified_dual_geo" : infOk ? "verified_ipinfo" : "verified_ipwhois",
    },
  };
}

export async function resolveNetworkAndGeo(
  req: NextRequest,
  ip: string,
  ipVersion: "IPv4" | "IPv6",
  isPrivate: boolean,
  isLoopback: boolean,
  timezone?: string
): Promise<{ ip: string; ipVersion: "IPv4" | "IPv6"; geo: GeoInfo }> {
  const cfCountry = req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country");
  const cfCity = req.headers.get("x-vercel-ip-city") || req.headers.get("cf-ipcity");
  const cfRegion = req.headers.get("x-vercel-ip-country-region") || req.headers.get("cf-region") || null;
  const cfLat = req.headers.get("x-vercel-ip-latitude") || req.headers.get("cf-iplatitude");
  const cfLng = req.headers.get("x-vercel-ip-longitude") || req.headers.get("cf-iplongitude");

  if (cfCountry && cfCountry !== "XX" && cfCountry !== "T1") {
    return {
      ip,
      ipVersion,
      geo: {
        country: countryCodeToEnglish(cfCountry),
        city: cfCity || "Detected City",
        region: cfRegion || cfCity || null,
        isp: "CDN Edge Routed",
        approxLat: cfLat ? Number(cfLat) : null,
        approxLng: cfLng ? Number(cfLng) : null,
        geoSource: "edge_geo_header",
      },
    };
  }

  // Loopback / local LAN adapter on host accessing local server -> resolve host's verified WAN IPv4 + Dual Geo
  if (isLoopback || isPrivate) {
    const wanHit = globalThis.__turanWanCache;
    if (wanHit && wanHit.expiresAt > Date.now()) {
      return { ip: wanHit.ip, ipVersion: wanHit.ipVersion, geo: wanHit.geo };
    }
    try {
      const verifiedWan = await queryVerifiedDualGeo(undefined, timezone);
      if (verifiedWan) {
        globalThis.__turanWanCache = {
          ip: verifiedWan.ip,
          ipVersion: verifiedWan.ipVersion,
          geo: verifiedWan.geo,
          expiresAt: Date.now() + 15 * 60_000,
        };
        return verifiedWan;
      }
    } catch {
      // fall through cleanly when offline
    }
  }

  if (!isPrivate) {
    const cache = getGeoCache();
    const hit = cache.get(ip);
    if (hit && hit.expiresAt > Date.now()) {
      return { ip, ipVersion, geo: hit.data };
    }

    try {
      const verifiedPublic = await queryVerifiedDualGeo(ip, timezone);
      if (verifiedPublic) {
        cache.set(ip, { data: verifiedPublic.geo, expiresAt: Date.now() + 15 * 60_000 });
        return verifiedPublic;
      }
    } catch {
      // fall through cleanly to timezone fallback
    }
  }

  const normalizedIp = isLoopback ? "127.0.0.1" : ip;
  const normalizedVer: "IPv4" | "IPv6" = normalizedIp.includes(":") ? "IPv6" : "IPv4";

  if (timezone && TIMEZONE_TO_LOCATION[timezone]) {
    const mapped = TIMEZONE_TO_LOCATION[timezone];
    return {
      ip: normalizedIp,
      ipVersion: normalizedVer,
      geo: {
        country: mapped.country,
        city: mapped.city,
        region: mapped.region,
        isp: isPrivate ? "Local / Private Network (LAN)" : "Direct ISP (Timezone Hint)",
        approxLat: null,
        approxLng: null,
        geoSource: isPrivate ? "local_network_timezone_hint" : "browser_timezone",
      },
    };
  }

  if (timezone && timezone.includes("/")) {
    const [regionPart, cityPart] = timezone.split("/");
    const cleanCity = (cityPart || "Unknown").replace(/_/g, " ");
    return {
      ip: normalizedIp,
      ipVersion: normalizedVer,
      geo: {
        country: regionPart,
        city: cleanCity,
        region: cleanCity,
        isp: isPrivate ? "Local / Private Network (LAN)" : "Direct ISP",
        approxLat: null,
        approxLng: null,
        geoSource: isPrivate ? "local_network_timezone_hint" : "browser_timezone",
      },
    };
  }

  return {
    ip: normalizedIp,
    ipVersion: normalizedVer,
    geo: {
      country: isPrivate ? "Local Network" : "Unknown",
      city: isPrivate ? "Localhost" : "Unknown",
      region: isPrivate ? "Local" : null,
      isp: isPrivate ? "Loopback / LAN" : "Unknown ISP",
      approxLat: null,
      approxLng: null,
      geoSource: "local_network",
    },
  };
}

export function buildVisitorFingerprintHash(ua: string, screenResolution: string, timezone: string): string {
  return crypto
    .createHash("sha256")
    .update(`tu-fp:${ua}:${screenResolution}:${timezone}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Normalize legacy SQLite "YYYY-MM-DD HH:MM:SS" or ISO timestamps cleanly to UTC ISO string.
 */
export function normalizeUtcIso(ts: unknown): string | null {
  if (!ts) return null;
  const str = String(ts).trim();
  if (!str) return null;
  if (str.includes("T") && str.endsWith("Z")) return str;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str)) {
    return `${str.replace(" ", "T")}Z`;
  }
  return str;
}

export function expireStaleActiveSessions(staleSeconds = 45): void {
  const db = getDb();
  const cutoffIso = new Date(Date.now() - staleSeconds * 1000).toISOString();
  const cutoffSqliteUtc = cutoffIso.slice(0, 19).replace("T", " ");

  // Handle both ISO ("T...Z") and legacy SQLite datetime formats accurately
  db.prepare(`
    UPDATE visitor_sessions
    SET is_active = 0,
        ended_at = COALESCE(ended_at, last_seen_at),
        exit_path = COALESCE(exit_path, current_path),
        last_action = CASE WHEN last_action = 'session_end' THEN 'session_end' ELSE 'session_timeout' END
    WHERE is_active = 1
      AND (
        (last_seen_at LIKE '%T%' AND last_seen_at < ?)
        OR (last_seen_at NOT LIKE '%T%' AND last_seen_at < ?)
      )
  `).run(cutoffIso, cutoffSqliteUtc);
}

export function buildLiveAnalyticsSnapshot(filters: AnalyticsFilterParams = {}) {
  expireStaleActiveSessions(45);
  const db = getDb();

  const whereClauses: string[] = [];
  const params: Array<string | number> = [];

  if (filters.country?.trim()) {
    whereClauses.push("(lower(vs.country) LIKE lower(?) OR lower(vs.city) LIKE lower(?))");
    params.push(`%${filters.country.trim()}%`, `%${filters.country.trim()}%`);
  }
  if (filters.page?.trim()) {
    whereClauses.push("(lower(vs.current_path) LIKE lower(?) OR lower(vs.entry_path) LIKE lower(?))");
    params.push(`%${filters.page.trim()}%`, `%${filters.page.trim()}%`);
  }
  if (filters.device?.trim()) {
    whereClauses.push("lower(vs.device_type) = lower(?)");
    params.push(filters.device.trim());
  }
  if (filters.activeOnly) {
    whereClauses.push("vs.is_active = 1");
  }
  if (filters.dateFrom?.trim()) {
    whereClauses.push("substr(vs.started_at, 1, 10) >= ?");
    params.push(filters.dateFrom.trim());
  }
  if (filters.dateTo?.trim()) {
    whereClauses.push("substr(vs.started_at, 1, 10) <= ?");
    params.push(filters.dateTo.trim());
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const visitorSessionsRaw = db
    .prepare(`
      SELECT vs.*,
             u.email as user_email,
             u.name as user_name,
             vis.first_seen_at as visitor_first_seen_at,
             vis.last_seen_at as visitor_last_seen_at,
             vis.total_sessions as visitor_total_sessions
      FROM visitor_sessions vs
      LEFT JOIN users u ON vs.user_id = u.id
      LEFT JOIN visitors vis ON vs.visitor_id = vis.visitor_id
      ${whereSql}
      ORDER BY vs.is_active DESC, vs.last_seen_at DESC
      LIMIT 200
    `)
    .all(...params) as Array<Record<string, unknown>>;

  const sessionPagesRows = db
    .prepare(`
      SELECT session_id,
             path,
             SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) as views,
             SUM(CASE WHEN event_type IN ('page_leave', 'heartbeat', 'session_end') THEN duration_sec ELSE 0 END) as dwell_sec
      FROM visitor_events
      WHERE event_type IN ('page_view', 'page_leave', 'heartbeat', 'session_end')
      GROUP BY session_id, path
      ORDER BY MAX(id) ASC
    `)
    .all() as Array<{ session_id: string; path: string; views: number; dwell_sec: number }>;

  const pagesBySession = new Map<string, Array<{ path: string; views: number; dwell_sec: number }>>();
  for (const r of sessionPagesRows) {
    const arr = pagesBySession.get(r.session_id) || [];
    arr.push({ path: r.path, views: Number(r.views || 1), dwell_sec: Number(r.dwell_sec || 0) });
    pagesBySession.set(r.session_id, arr);
  }

  const visitorSessions = visitorSessionsRaw.map((row) => {
    const sid = String(row.session_id);
    return {
      ...row,
      is_live: Number(row.is_active) === 1 ? 1 : 0,
      started_at: normalizeUtcIso(row.started_at) || String(row.started_at),
      last_seen_at: normalizeUtcIso(row.last_seen_at) || String(row.last_seen_at),
      ended_at: normalizeUtcIso(row.ended_at),
      visitor_first_seen_at: normalizeUtcIso(row.visitor_first_seen_at) || normalizeUtcIso(row.started_at),
      visitor_last_seen_at: normalizeUtcIso(row.visitor_last_seen_at) || normalizeUtcIso(row.last_seen_at),
      pages_viewed: pagesBySession.get(sid) || [{ path: String(row.current_path || "/"), views: 1, dwell_sec: Number(row.total_duration_sec || 0) }],
    };
  });

  const activeSessionsList = visitorSessions.filter((s) => s.is_live === 1);

  // Deduplicated unique live visitors right now
  const activeVisitorRow = db
    .prepare("SELECT COUNT(DISTINCT visitor_id) as c FROM visitor_sessions WHERE is_active = 1")
    .get() as { c: number };
  const totalUniqueVisitorsRow = db.prepare("SELECT COUNT(*) as c FROM visitors").get() as { c: number };
  const totalSessionsRow = db.prepare("SELECT COUNT(*) as c FROM visitor_sessions").get() as { c: number };

  const formStats = db
    .prepare(`
      SELECT
        SUM(CASE WHEN event_type = 'form_start' THEN 1 ELSE 0 END) as starts,
        SUM(CASE WHEN event_type = 'form_submit' THEN 1 ELSE 0 END) as submits
      FROM visitor_events
    `)
    .get() as { starts: number | null; submits: number | null };

  const formStarts = Number(formStats?.starts || 0);
  const formSubmits = Number(formStats?.submits || 0);
  const conversionRatePct = formStarts > 0 ? Math.min(100, Number(((formSubmits / formStarts) * 100).toFixed(1))) : 0;

  // Daily (14d), Weekly (12w), Monthly (12m) charts computed directly from real DB rows
  const dailyTraffic = db
    .prepare(`
      SELECT substr(started_at, 1, 10) as period,
             COUNT(DISTINCT visitor_id) as unique_visitors,
             COUNT(*) as sessions,
             SUM(page_views_count) as page_views,
             SUM(clicks_count) as clicks
      FROM visitor_sessions
      GROUP BY substr(started_at, 1, 10)
      ORDER BY period DESC
      LIMIT 14
    `)
    .all()
    .reverse();

  const weeklyTraffic = db
    .prepare(`
      SELECT strftime('%Y-W%W', replace(replace(started_at, 'T', ' '), 'Z', '')) as period,
             COUNT(DISTINCT visitor_id) as unique_visitors,
             COUNT(*) as sessions,
             SUM(page_views_count) as page_views,
             SUM(clicks_count) as clicks
      FROM visitor_sessions
      GROUP BY period
      ORDER BY period DESC
      LIMIT 12
    `)
    .all()
    .reverse();

  const monthlyTraffic = db
    .prepare(`
      SELECT substr(started_at, 1, 7) as period,
             COUNT(DISTINCT visitor_id) as unique_visitors,
             COUNT(*) as sessions,
             SUM(page_views_count) as page_views,
             SUM(clicks_count) as clicks
      FROM visitor_sessions
      GROUP BY period
      ORDER BY period DESC
      LIMIT 12
    `)
    .all()
    .reverse();

  const topPages = db
    .prepare(`
      SELECT path,
             SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) as views,
             COUNT(DISTINCT visitor_id) as unique_visitors,
             ROUND(AVG(CASE WHEN event_type IN ('page_leave', 'heartbeat') AND duration_sec > 0 THEN duration_sec END), 1) as avg_duration
      FROM visitor_events
      WHERE event_type IN ('page_view', 'page_leave', 'heartbeat')
      GROUP BY path
      HAVING views > 0
      ORDER BY views DESC
      LIMIT 15
    `)
    .all();

  const topButtons = db
    .prepare(`
      SELECT element_label, path, COUNT(*) as clicks
      FROM visitor_events
      WHERE event_type = 'button_click' AND element_label IS NOT NULL
      GROUP BY element_label, path
      ORDER BY clicks DESC
      LIMIT 15
    `)
    .all();

  const serviceInterest = db
    .prepare(`
      SELECT path, COUNT(*) as hits, COUNT(DISTINCT visitor_id) as unique_visitors
      FROM visitor_events
      WHERE event_type = 'page_view'
        AND (path LIKE '/services%' OR path LIKE '/quote%' OR path LIKE '/tracking%' OR path LIKE '/trucks-for-sale%' OR path LIKE '/careers%')
      GROUP BY path
      ORDER BY hits DESC
      LIMIT 12
    `)
    .all();

  const navigationFlows = db
    .prepare(`
      SELECT COALESCE(from_path, '(Entry)') as from_path, path as to_path, COUNT(*) as transitions
      FROM visitor_events
      WHERE event_type = 'page_view'
      GROUP BY from_path, path
      ORDER BY transitions DESC
      LIMIT 12
    `)
    .all();

  const trafficSources = db
    .prepare(`
      SELECT COALESCE(NULLIF(utm_source, ''), NULLIF(referrer, ''), 'Direct') as source,
             COUNT(DISTINCT visitor_id) as unique_visitors,
             COUNT(*) as sessions
      FROM visitor_sessions
      GROUP BY source
      ORDER BY sessions DESC
      LIMIT 10
    `)
    .all();

  const recentEventsRaw = db
    .prepare(`
      SELECT ve.*, vs.ip_address, vs.country, vs.city, vs.device_type, vs.browser
      FROM visitor_events ve
      JOIN visitor_sessions vs ON ve.session_id = vs.session_id
      ORDER BY ve.id DESC
      LIMIT 60
    `)
    .all() as Array<Record<string, unknown>>;

  const recentEvents = recentEventsRaw.map((ev) => ({
    ...ev,
    created_at: normalizeUtcIso(ev.created_at) || String(ev.created_at),
  }));

  const uniqueVisitorsList = db
    .prepare(`
      SELECT *
      FROM visitors
      ORDER BY last_seen_at DESC
      LIMIT 100
    `)
    .all() as Array<Record<string, unknown>>;

  // Device, Country, City, Browser & OS Distributions (100% real SQLite aggregates)
  const devRows = db
    .prepare("SELECT COALESCE(NULLIF(device_type, ''), 'Desktop') as device_type, COUNT(*) as count FROM visitor_sessions GROUP BY device_type ORDER BY count DESC")
    .all() as Array<{ device_type: string; count: number }>;
  const devTotal = Math.max(1, devRows.reduce((acc, r) => acc + Number(r.count || 0), 0));
  const deviceDistribution = devRows.map((r) => ({
    deviceType: r.device_type,
    count: Number(r.count),
    pct: Math.round((Number(r.count) / devTotal) * 100),
  }));

  const countryDistribution = db
    .prepare("SELECT COALESCE(NULLIF(country, ''), 'Unknown') as country, COUNT(*) as count FROM visitor_sessions GROUP BY country ORDER BY count DESC LIMIT 10")
    .all() as Array<{ country: string; count: number }>;

  const cityDistribution = db
    .prepare("SELECT COALESCE(NULLIF(city, ''), 'Unknown') as city, COALESCE(NULLIF(country, ''), 'Unknown') as country, COUNT(*) as count FROM visitor_sessions GROUP BY city, country ORDER BY count DESC LIMIT 10")
    .all() as Array<{ city: string; country: string; count: number }>;

  const rawBrowserRows = db
    .prepare("SELECT COALESCE(NULLIF(browser, ''), 'Other') as browser, COUNT(*) as count FROM visitor_sessions GROUP BY browser ORDER BY count DESC")
    .all() as Array<{ browser: string; count: number }>;
  const browserMap = new Map<string, number>();
  for (const r of rawBrowserRows) {
    const clean = r.browser.replace("Google ", "").replace("Mozilla ", "");
    browserMap.set(clean, (browserMap.get(clean) || 0) + Number(r.count));
  }
  const browserDistribution = Array.from(browserMap.entries())
    .map(([browser, count]) => ({ browser, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const rawOsRows = db
    .prepare("SELECT COALESCE(NULLIF(os, ''), 'Other') as os, COUNT(*) as count FROM visitor_sessions GROUP BY os ORDER BY count DESC")
    .all() as Array<{ os: string; count: number }>;
  const osMap = new Map<string, number>();
  for (const r of rawOsRows) {
    const low = r.os.toLowerCase();
    const family = low.includes("windows")
      ? "Windows"
      : low.includes("android")
        ? "Android"
        : low.includes("ios")
          ? "iOS"
          : low.includes("mac")
            ? "macOS"
            : low.includes("linux")
              ? "Linux"
              : low.includes("chromeos")
                ? "ChromeOS"
                : r.os;
    osMap.set(family, (osMap.get(family) || 0) + Number(r.count));
  }
  const osDistribution = Array.from(osMap.entries())
    .map(([os, count]) => ({ os, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const getPageTitle = (p: string): string => {
    if (p === "/") return "Turan Union Logistics — Enterprise Freight Platform";
    if (p === "/trucks-for-sale") return "Trucks for Sale | Commercial Fleet Inventory";
    if (p.startsWith("/trucks-for-sale/")) return `Truck Detail · ${p.replace("/trucks-for-sale/", "")}`;
    if (p === "/quote") return "Smart Freight Cost Calculator & PDF Quote";
    if (p === "/tracking") return "Real-Time Shipment Tracking & Route Map";
    if (p === "/careers/driver" || p === "/careers") return "Driver Careers & CDL-A Application Portal";
    if (p === "/services") return "Enterprise Logistics Services (8 Divisions)";
    if (p.startsWith("/services/")) return `Service · ${p.replace("/services/", "")}`;
    if (p === "/blog") return "Logistics News & Insights";
    if (p.startsWith("/blog/")) return `Article · ${p.replace("/blog/", "")}`;
    if (p === "/fleet") return "Modern Class-8 Fleet & Equipment";
    if (p === "/about") return "About Turan Union Logistics";
    if (p === "/contact") return "Contact 24/7 Dispatch Desk";
    return p;
  };

  const enrichedTopPages = (topPages as Array<{ path: string; views: number; unique_visitors: number; avg_duration: number | null }>).map((p) => ({
    ...p,
    title: getPageTitle(p.path),
  }));

  return {
    serverNow: new Date().toISOString(),
    summary: {
      activeVisitorsCount: Number(activeVisitorRow?.c || 0),
      activeSessionsCount: activeSessionsList.length,
      totalUniqueVisitors: Number(totalUniqueVisitorsRow?.c || 0),
      totalSessions: Number(totalSessionsRow?.c || 0),
      formStarts,
      formSubmits,
      conversionRatePct,
    },
    activeVisitors: activeSessionsList,
    visitorSessions,
    uniqueVisitorsList,
    visitorEvents: recentEvents,
    topPages: enrichedTopPages,
    topButtons,
    serviceInterest,
    navigationFlows,
    trafficSources,
    dailyTraffic,
    weeklyTraffic,
    monthlyTraffic,
    deviceDistribution,
    countryDistribution,
    cityDistribution,
    browserDistribution,
    osDistribution,
  };
}
