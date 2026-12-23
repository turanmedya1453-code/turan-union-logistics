import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { enforceApiSecurityGuard } from "@/lib/security";
import { listFeatureControls, seedDefaultFeatureControls } from "@/lib/feature-controls";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  ensureSeeded();
  seedDefaultFeatureControls();
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 1000 });
  if (guardErr) return guardErr;

  const controls = listFeatureControls();
  return NextResponse.json(
    { controls },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

export async function POST() {
  return NextResponse.json({ error: "Unauthorized. Super Admin privileges required." }, { status: 401 });
}

export async function PUT() {
  return NextResponse.json({ error: "Unauthorized. Super Admin privileges required." }, { status: 401 });
}

export async function DELETE() {
  return NextResponse.json({ error: "Unauthorized. Super Admin privileges required." }, { status: 401 });
}
