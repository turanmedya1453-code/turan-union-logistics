import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { checkRateLimit, getSessionFromRequest, isIpBlocked } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import {
  buildVisitorFingerprintHash,
  extractClientIpInfo,
  isBotUserAgent,
  parseDetailedUserAgent,
  publishAnalyticsUpdate,
  resolveNetworkAndGeo,
} from "@/lib/analytics-server";

const ALLOWED_EVENTS = new Set([
  "session_start",
  "page_view",
  "page_leave",
  "button_click",
  "heartbeat",
  "form_start",
  "form_submit",
  "session_end",
]);

const VISITOR_COOKIE_NAME = "tu_vid";

export async function POST(req: NextRequest) {
  ensureSeeded();
  const ua = req.headers.get("user-agent") || "";
  if (isBotUserAgent(ua)) {
    return NextResponse.json({ ok: true, filtered: "bot" });
  }

  const { ip: rawIp, ipVersion: rawIpVersion, isPrivate, isLoopback } = extractClientIpInfo(req);
  if (isIpBlocked(rawIp)) {
    return NextResponse.json({ error: "Blocked" }, { status: 403 });
  }

  if (!checkRateLimit(`collect:${rawIp}`, 240, 60_000)) {
    return NextResponse.json({ ok: false, error: "Telemetry rate limited" }, { status: 429 });
  }

  const rawText = await req.text();
  if (rawText.length > 8192) {
    return NextResponse.json({ ok: false }, { status: 413 });
  }

  // Run lightweight WAF check without auto-banning normal telemetry labels, or enforce standard guard
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 240, inspectBodyText: rawText });
  if (guardErr) return guardErr;

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const sessionId = String(body.sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const clientVisitorId = String(body.visitorId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const cookieVisitorId = (req.cookies.get(VISITOR_COOKIE_NAME)?.value || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const visitorId = cookieVisitorId || clientVisitorId || `v-${crypto.randomUUID().slice(0, 12)}`;

  const eventType = String(body.eventType || "page_view");
  if (!ALLOWED_EVENTS.has(eventType)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const pagePath = String(body.path || "/").slice(0, 160);
  const fromPath = body.fromPath ? String(body.fromPath).slice(0, 160) : null;
  const serviceSlug = body.serviceSlug ? String(body.serviceSlug).slice(0, 80) : null;
  const elementLabel = body.elementLabel ? String(body.elementLabel).slice(0, 120) : null;
  const durationSec = Math.max(0, Math.min(3600, Math.round(Number(body.durationSec || 0))));
  const screenResolution = body.screenResolution ? String(body.screenResolution).slice(0, 32) : "Unknown";
  const referrer = String(body.referrer || "Direct").slice(0, 200);
  const utmSource = body.utmSource ? String(body.utmSource).slice(0, 80) : null;
  const timezone = body.timezone ? String(body.timezone).slice(0, 80) : "UTC";

  if (!sessionId || pagePath.startsWith("/ops/")) {
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  const authUser = getSessionFromRequest(req);
  const { deviceType, browser, browserVersion, os } = parseDetailedUserAgent(ua);
  const fpHash = buildVisitorFingerprintHash(ua, screenResolution, timezone);
  const { ip, ipVersion, geo } = await resolveNetworkAndGeo(req, rawIp, rawIpVersion, isPrivate, isLoopback, timezone);
  const nowIso = new Date().toISOString();

  // Deduplicate visitor record across tabs/sessions
  const existingVisitor = db.prepare("SELECT visitor_id FROM visitors WHERE visitor_id = ?").get(visitorId) as
    | { visitor_id: string }
    | undefined;

  const existingSession = db.prepare("SELECT session_id FROM visitor_sessions WHERE session_id = ?").get(sessionId) as
    | { session_id: string }
    | undefined;

  if (!existingVisitor) {
    db.prepare(`
      INSERT INTO visitors (
        visitor_id, fingerprint_hash, ip_address, ip_version, country, city, region, isp,
        approx_lat, approx_lng, geo_source, device_type, browser, browser_version, os,
        screen_resolution, first_seen_at, last_seen_at, total_sessions, total_page_views, total_clicks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      visitorId,
      fpHash,
      ip,
      ipVersion,
      geo.country,
      geo.city,
      geo.region,
      geo.isp,
      geo.approxLat,
      geo.approxLng,
      geo.geoSource,
      deviceType,
      browser,
      browserVersion,
      os,
      screenResolution,
      nowIso,
      nowIso,
      eventType === "page_view" ? 1 : 0,
      eventType === "button_click" ? 1 : 0
    );
  } else {
    db.prepare(`
      UPDATE visitors
      SET ip_address = ?,
          ip_version = ?,
          country = CASE WHEN ? != 'Unknown' THEN ? ELSE country END,
          city = CASE WHEN ? NOT IN ('Detected City', 'Unknown', '') THEN ? ELSE city END,
          region = COALESCE(?, region),
          isp = COALESCE(?, isp),
          approx_lat = COALESCE(?, approx_lat),
          approx_lng = COALESCE(?, approx_lng),
          geo_source = CASE WHEN ? NOT IN ('Detected City', 'Unknown', '') THEN ? ELSE geo_source END,
          device_type = ?,
          browser = ?,
          browser_version = ?,
          os = ?,
          screen_resolution = CASE WHEN ? != 'Unknown' THEN ? ELSE screen_resolution END,
          last_seen_at = ?,
          total_sessions = total_sessions + ?,
          total_page_views = total_page_views + ?,
          total_clicks = total_clicks + ?
      WHERE visitor_id = ?
    `).run(
      ip,
      ipVersion,
      geo.country,
      geo.country,
      geo.city,
      geo.city,
      geo.region,
      geo.isp,
      geo.approxLat,
      geo.approxLng,
      geo.city,
      geo.geoSource,
      deviceType,
      browser,
      browserVersion,
      os,
      screenResolution,
      screenResolution,
      nowIso,
      existingSession ? 0 : 1,
      eventType === "page_view" ? 1 : 0,
      eventType === "button_click" ? 1 : 0,
      visitorId
    );
  }

  const lastActionText =
    eventType === "button_click" && elementLabel
      ? `Click: ${elementLabel}`
      : eventType === "form_start"
        ? `Form Start (${elementLabel || pagePath})`
        : eventType === "form_submit"
          ? `Form Submit (${elementLabel || pagePath})`
          : eventType === "session_end"
            ? "Left Site / Tab Closed"
            : eventType === "page_leave"
              ? `Left ${pagePath}`
              : eventType === "heartbeat"
                ? `Active on ${pagePath}`
                : eventType === "session_start"
                  ? `Entered ${pagePath}`
                  : `Viewed ${pagePath}`;

  const isClosing = eventType === "session_end";

  if (!existingSession) {
    db.prepare(`
      INSERT INTO visitor_sessions (
        session_id, visitor_id, user_id, ip_address, ip_version, country, city, region, isp,
        approx_lat, approx_lng, geo_source, device_type, browser, browser_version, os,
        screen_resolution, fingerprint_hash, referrer, utm_source, is_returning,
        entry_path, current_path, exit_path, last_action, is_active,
        page_views_count, clicks_count, total_duration_sec, started_at, last_seen_at, ended_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId,
      visitorId,
      authUser?.uid ?? null,
      ip,
      ipVersion,
      geo.country,
      geo.city,
      geo.region,
      geo.isp,
      geo.approxLat,
      geo.approxLng,
      geo.geoSource,
      deviceType,
      browser,
      browserVersion,
      os,
      screenResolution,
      fpHash,
      referrer || "Direct",
      utmSource,
      existingVisitor ? 1 : 0,
      pagePath,
      pagePath,
      isClosing ? pagePath : null,
      lastActionText,
      isClosing ? 0 : 1,
      eventType === "page_view" ? 1 : 0,
      eventType === "button_click" ? 1 : 0,
      durationSec,
      nowIso,
      nowIso,
      isClosing ? nowIso : null
    );
  } else {
    db.prepare(`
      UPDATE visitor_sessions
      SET user_id = COALESCE(?, user_id),
          ip_address = ?,
          ip_version = ?,
          country = CASE WHEN ? != 'Unknown' THEN ? ELSE country END,
          city = CASE WHEN ? NOT IN ('Detected City', 'Unknown', '') THEN ? ELSE city END,
          region = COALESCE(?, region),
          isp = COALESCE(?, isp),
          geo_source = CASE WHEN ? NOT IN ('Detected City', 'Unknown', '') THEN ? ELSE geo_source END,
          current_path = CASE WHEN ? != 'page_leave' THEN ? ELSE current_path END,
          exit_path = CASE WHEN ? IN ('page_leave', 'session_end') THEN ? ELSE exit_path END,
          last_action = ?,
          is_active = CASE WHEN ? = 'session_end' THEN 0 ELSE 1 END,
          ended_at = CASE WHEN ? = 'session_end' THEN ? ELSE NULL END,
          page_views_count = page_views_count + ?,
          clicks_count = clicks_count + ?,
          total_duration_sec = total_duration_sec + ?,
          last_seen_at = ?
      WHERE session_id = ?
    `).run(
      authUser?.uid ?? null,
      ip,
      ipVersion,
      geo.country,
      geo.country,
      geo.city,
      geo.city,
      geo.region,
      geo.isp,
      geo.city,
      geo.geoSource,
      eventType,
      pagePath,
      eventType,
      pagePath,
      lastActionText,
      eventType,
      eventType,
      nowIso,
      eventType === "page_view" ? 1 : 0,
      eventType === "button_click" ? 1 : 0,
      eventType === "page_leave" || eventType === "heartbeat" || eventType === "session_end" ? durationSec : 0,
      nowIso,
      sessionId
    );
  }

  db.prepare(`
    INSERT INTO visitor_events (
      session_id, visitor_id, event_type, path, from_path, service_slug, element_label, duration_sec, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(sessionId, visitorId, eventType, pagePath, fromPath, serviceSlug, elementLabel, durationSec, nowIso);

  publishAnalyticsUpdate(eventType);

  const response = NextResponse.json({ ok: true, visitorId });
  if (!cookieVisitorId) {
    response.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
