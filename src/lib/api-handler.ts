import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logger";

export async function readBoundedJsonBody<T = Record<string, unknown>>(
  req: NextRequest,
  maxBytes = 65_536
): Promise<
  | { ok: true; rawText: string; data: T }
  | { ok: false; response: NextResponse }
> {
  const headerLen = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(headerLen) && headerLen > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Payload too large. Maximum allowed size is ${Math.round(maxBytes / 1024)}KB.` },
        { status: 413 }
      ),
    };
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unable to read request payload." }, { status: 400 }),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Payload too large. Maximum allowed size is ${Math.round(maxBytes / 1024)}KB.` },
        { status: 413 }
      ),
    };
  }

  try {
    const data = (rawText ? JSON.parse(rawText) : {}) as T;
    return { ok: true, rawText, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 }),
    };
  }
}

export async function withApiHandler(
  routeTag: string,
  req: NextRequest,
  handler: (requestId: string) => Promise<NextResponse>
): Promise<NextResponse> {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();
  try {
    const res = await handler(requestId);
    res.headers.set("X-Request-Id", requestId);
    return res;
  } catch (err) {
    logger.error("api_unhandled_error", {
      requestId,
      route: routeTag,
      method: req.method,
      path: req.nextUrl.pathname,
      durationMs: Date.now() - startedAt,
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Internal server error. Please try again later.", requestId },
      { status: 500, headers: { "X-Request-Id": requestId } }
    );
  }
}
