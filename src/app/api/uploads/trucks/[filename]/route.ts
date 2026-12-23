import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads", "trucks");
const SAFE_FILENAME_RE = /^[a-f0-9-]+\.(jpg|png|webp)$/i;

export async function GET(req: NextRequest, context: { params: Promise<{ filename: string }> }) {
  return withApiHandler("GET /api/uploads/trucks/[filename]", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 240 });
    if (guardErr) return guardErr;

    const { filename } = await context.params;
    if (!SAFE_FILENAME_RE.test(filename)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const resolved = path.resolve(UPLOAD_DIR, path.basename(filename));
    if (!resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep) || !fs.existsSync(resolved)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    const bytes = fs.readFileSync(resolved);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  });
}
