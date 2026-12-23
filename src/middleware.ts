import { NextRequest, NextResponse } from "next/server";

const EDGE_WAF_PATTERNS: RegExp[] = [
  /(\bunion\b(?:\s+|\/\*[\s\S]*?\*\/)+(?:all\s+)?select\b|\bor\b\s+1\s*=\s*1\b|;\s*drop\s+table\b|\bsleep\s*\(|\bxp_cmdshell\b)/i,
  /(<\s*script\b|javascript\s*:|\bonerror\s*=|\bonload\s*=|document\.cookie)/i,
  /(\$\([^)]+\)|;\s*(?:cat|ls|id|whoami|curl|wget|bash|sh|powershell|cmd\.exe)\b|`[^`]+`)/i,
  /(\.\.[/\\]\.\.|\/etc\/passwd|\/etc\/shadow|win\.ini)/i,
];

const SCANNER_TRAPS = [
  "/wp-admin",
  "/wp-login.php",
  "/phpmyadmin",
  "/.env",
  "/.git",
  "/xmlrpc.php",
  "/administrator",
  "/cgi-bin",
];

// Lightweight Edge rate limiter
const edgeRateMap = new Map<string, { count: number; resetAt: number }>();

function checkEdgeRate(key: string, maxReq: number): boolean {
  const now = Date.now();
  const entry = edgeRateMap.get(key);
  if (!entry || entry.resetAt < now) {
    edgeRateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxReq) return false;
  entry.count += 1;
  return true;
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const lowerPath = pathname.toLowerCase();

  // 1. Block known vulnerability scanners / secret file probes immediately
  if (SCANNER_TRAPS.some((trap) => lowerPath === trap || lowerPath.startsWith(trap + "/"))) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Redirect /index.html cleanly to root landing page
  if (lowerPath === "/index.html") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 2. Edge WAF inspection on non-API pages (API routes use deep Node WAF + Auto-IDS IP banning)
  if (!pathname.startsWith("/api/")) {
    let decodedTarget = `${pathname}${search}`;
    try {
      decodedTarget = decodeURIComponent(decodedTarget.replace(/\+/g, " "));
    } catch {
      // keep raw
    }
    const paramValues = Array.from(req.nextUrl.searchParams.values()).join(" ");
    const targetToCheck = `${decodedTarget} ${paramValues}`;

    for (const pat of EDGE_WAF_PATTERNS) {
      if (pat.test(targetToCheck)) {
        return NextResponse.json(
          { error: "Blocked by Edge Web Application Firewall." },
          { status: 403 }
        );
      }
    }
  }

  // 3. Explicit CORS Policy & Preflight Handling for /api/*
  const isApi = pathname.startsWith("/api/");
  const origin = req.headers.get("origin");
  const reqHost = req.headers.get("host");
  const extraAllowed = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const isOriginAllowed = (() => {
    if (!origin) return true;
    try {
      const originUrl = new URL(origin);
      if (reqHost && originUrl.host === reqHost) return true;
      return extraAllowed.includes(origin);
    } catch {
      return false;
    }
  })();

  if (isApi && req.method === "OPTIONS") {
    if (!isOriginAllowed) {
      return new NextResponse(null, { status: 403 });
    }
    return new NextResponse(null, {
      status: 204,
      headers: {
        ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, Idempotency-Key",
        "Access-Control-Allow-Credentials": "true",
        Vary: "Origin",
      },
    });
  }

  // 4. Edge DDoS / Burst Rate Limit (strict on /ops and /api/auth)
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    (process.env.TRUST_PROXY !== "false" ? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : undefined) ||
    req.headers.get("x-real-ip")?.trim() ||
    "127.0.0.1";
  const isSensitive = pathname.startsWith("/ops/") || pathname.startsWith("/api/ops/") || pathname.startsWith("/api/auth/");
  const maxPerMin = isSensitive ? 120 : 300;
  if (!checkEdgeRate(`${ip}:${isSensitive ? "sec" : "pub"}`, maxPerMin)) {
    return NextResponse.json(
      { error: "Too many requests. Rate limit enforced." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  // 5. Attach hardened OWASP, CORS & anti-indexing headers
  const res = NextResponse.next();
  if (isApi && origin && isOriginAllowed) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Vary", "Origin");
  }
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  res.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  );

  const isHiddenPortal =
    pathname.startsWith("/ops/") ||
    pathname.startsWith("/drv/") ||
    pathname.startsWith("/cli/") ||
    pathname.startsWith("/api/ops/");

  if (isHiddenPortal) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    res.headers.set("Referrer-Policy", "no-referrer");
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  } else {
    res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
