import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";

export async function GET(req: NextRequest) {
  return withApiHandler("GET /api/auth/me", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 180 });
    if (guardErr) return guardErr;

    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }
    return NextResponse.json({
      user: {
        id: session.uid,
        email: session.email,
        name: session.name,
        role: session.role,
      },
    });
  });
}
