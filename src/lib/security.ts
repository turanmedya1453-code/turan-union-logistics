import { NextRequest, NextResponse } from "next/server";
import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { checkRateLimit, getClientIp, isIpBlocked, recordAuditLog, recordSecurityAlert } from "./auth";

// Attack strike counter in memory for automatic intrusion blocking
const ipThreatStrikes = new Map<string, { strikes: number; resetAt: number }>();

const WAF_RULES: Array<{ name: string; severity: "high" | "critical"; pattern: RegExp }> = [
  {
    name: "SQL_INJECTION",
    severity: "critical",
    pattern: /(\bunion\b(?:\s+|\/\*[\s\S]*?\*\/)+(?:all\s+)?select\b|\bor\b\s+1\s*=\s*1\b|;\s*drop\s+table\b|\bsleep\s*\(|\bbenchmark\s*\(|\bxp_cmdshell\b|information_schema)/i,
  },
  {
    name: "XSS_PAYLOAD",
    severity: "high",
    pattern: /(<\s*script\b|javascript\s*:|\bonerror\s*=|\bonload\s*=|document\.cookie|<\s*iframe\b)/i,
  },
  {
    name: "RCE_COMMAND_INJECTION",
    severity: "critical",
    pattern: /(\$\([^)]+\)|;\s*(?:cat|ls|id|whoami|curl|wget|bash|sh|nc|powershell|cmd\.exe)\b|`[^`]+`|\bchild_process\b|\beval\s*\()/i,
  },
  {
    name: "PATH_TRAVERSAL",
    severity: "high",
    pattern: /(\.\.[/\\]\.\.|\/etc\/passwd|\/etc\/shadow|win\.ini|boot\.ini)/i,
  },
];

export function inspectStringWithWaf(input: string): { matched: boolean; rule?: string; severity?: "high" | "critical" } {
  for (const r of WAF_RULES) {
    if (r.pattern.test(input)) {
      return { matched: true, rule: r.name, severity: r.severity };
    }
  }
  return { matched: false };
}

export function registerThreatStrike(ipAddress: string, reason: string, path: string, immediateBan = false): boolean {
  const now = Date.now();
  const entry = ipThreatStrikes.get(ipAddress);
  const strikes = !entry || entry.resetAt < now ? 1 : entry.strikes + 1;
  ipThreatStrikes.set(ipAddress, { strikes, resetAt: now + 15 * 60_000 });

  if (immediateBan || strikes >= 3) {
    try {
      const db = getDb();
      db.prepare("INSERT OR REPLACE INTO blocked_ips (ip_address, reason, blocked_by) VALUES (?, ?, ?)").run(
        ipAddress,
        `Auto-IDS: ${reason} (${strikes} strikes)`,
        "WAF_AUTO_IDS"
      );
      recordAuditLog({
        actorEmail: "system:waf-ids",
        action: "AUTO_BLOCK_IP",
        targetType: "ip",
        targetId: ipAddress,
        details: { reason, path, strikes },
        ipAddress,
      });
    } catch {
      // non-fatal
    }
    return true;
  }
  return false;
}

export function isAdminIpAllowed(ipAddress: string): boolean {
  const db = getDb();
  const rows = db.prepare("SELECT ip_address FROM admin_ip_allowlist").all() as Array<{ ip_address: string }>;
  // If allowlist is empty, allow any non-blocked IP; once configured, strictly enforce allowlist
  if (rows.length === 0) return true;
  return rows.some((r) => r.ip_address === ipAddress || r.ip_address === "*");
}

export function verifyCsrfOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  const secFetchSite = req.headers.get("sec-fetch-site");

  // Reject cross-site browser requests explicitly
  if (secFetchSite && secFetchSite === "cross-site") {
    return false;
  }
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Node-side Deep Security Guard:
 * 1. Blocked IP enforcement
 * 2. Sliding-window DDoS / API Rate Limit
 * 3. CSRF Origin check on mutations
 * 4. WAF payload inspection (URL + body) with Auto-IDS IP banning
 */
export function enforceApiSecurityGuard(
  req: NextRequest,
  options: { maxPerMin?: number; inspectBodyText?: string; isAdminRoute?: boolean } = {}
): NextResponse | null {
  ensureSeeded();
  const ip = getClientIp(req);
  const path = req.nextUrl.pathname;

  if (isIpBlocked(ip)) {
    return NextResponse.json({ error: "Access denied by WAF IP policy." }, { status: 403 });
  }

  if (options.isAdminRoute && !isAdminIpAllowed(ip)) {
    recordSecurityAlert({
      severity: "high",
      alertType: "ADMIN_IP_ALLOWLIST_DENIED",
      ipAddress: ip,
      path,
      details: "Admin route access attempted from non-allowlisted IP.",
    });
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (!verifyCsrfOrigin(req)) {
    recordSecurityAlert({
      severity: "high",
      alertType: "CSRF_ORIGIN_MISMATCH",
      ipAddress: ip,
      path,
      details: `Rejected cross-origin mutation from origin=${req.headers.get("origin") || "unknown"}`,
    });
    return NextResponse.json({ error: "CSRF validation failed." }, { status: 403 });
  }

  const limit = options.maxPerMin ?? 120;
  if (!checkRateLimit(`api:${ip}:${path}`, limit, 60_000)) {
    recordSecurityAlert({
      severity: "high",
      alertType: "DDOS_RATE_LIMIT_EXCEEDED",
      ipAddress: ip,
      path,
      details: `Exceeded ${limit} req/min threshold`,
    });
    registerThreatStrike(ip, "Rate limit flood", path, false);
    return NextResponse.json({ error: "Rate limit exceeded. Slow down." }, { status: 429, headers: { "Retry-After": "60" } });
  }

  // Inspect query string + decoded searchParams values + body with WAF signatures
  const rawQuery = req.nextUrl.search || "";
  const decodedQuery = (() => {
    try {
      return decodeURIComponent(rawQuery.replace(/\+/g, " "));
    } catch {
      return rawQuery;
    }
  })();
  const paramValues = Array.from(req.nextUrl.searchParams.values()).join(" ");

  const combinedInput = `${decodedQuery}\n${paramValues}\n${options.inspectBodyText || ""}`;
  const wafHit = inspectStringWithWaf(combinedInput);
  if (wafHit.matched) {
    recordSecurityAlert({
      severity: wafHit.severity || "critical",
      alertType: `WAF_${wafHit.rule}`,
      ipAddress: ip,
      path,
      details: `Blocked ${wafHit.rule} attempt in request payload/query`,
    });
    // Immediate auto-block on critical SQLi/RCE or 3 strikes
    const banned = registerThreatStrike(ip, wafHit.rule || "WAF_BLOCK", path, wafHit.severity === "critical");
    return NextResponse.json(
      { error: "Request blocked by Web Application Firewall.", rule: wafHit.rule, ipBlocked: banned },
      { status: 403 }
    );
  }

  return null;
}
