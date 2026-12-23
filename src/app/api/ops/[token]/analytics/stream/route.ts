import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, verifyEncryptedAdminRouteToken } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { subscribeAnalytics } from "@/lib/analytics-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  if (!verifyEncryptedAdminRouteToken(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Super Admin privileges strictly required." }, { status: 403 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let pingTimer: NodeJS.Timeout | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          // ignore if closed
        }
      };

      send("connected", { ts: new Date().toISOString() });

      unsubscribe = subscribeAnalytics((payload) => {
        send("analytics_update", payload);
      });

      pingTimer = setInterval(() => {
        send("ping", { ts: new Date().toISOString() });
      }, 15_000);
    },
    cancel() {
      if (pingTimer) clearInterval(pingTimer);
      if (unsubscribe) unsubscribe();
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
