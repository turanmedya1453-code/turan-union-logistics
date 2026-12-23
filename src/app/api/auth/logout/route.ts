import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionFromRequest, recordAuditLog, revokeSessionByJti, SESSION_COOKIE_NAME } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";

export async function POST(req: NextRequest) {
  return withApiHandler("POST /api/auth/logout", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60 });
    if (guardErr) return guardErr;

    const session = getSessionFromRequest(req);
    if (session) {
      revokeSessionByJti(session.jti);
      recordAuditLog({
        actorUserId: session.uid,
        actorEmail: session.email,
        action: "LOGOUT",
        targetType: "auth",
        ipAddress: getClientIp(req),
      });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: "",
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    return res;
  });
}
