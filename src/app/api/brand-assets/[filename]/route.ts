import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";
import { getServerSiteConfig } from "@/lib/site-config-server";

export const dynamic = "force-dynamic";

const BRAND_UPLOAD_DIR = path.join(process.cwd(), "data", "uploads", "brand");
const PUBLIC_IMAGES_DIR = path.join(process.cwd(), "public", "images");
const SAFE_FILENAME_RE = /^[a-z0-9-]+\.(jpg|png|webp)$/i;

function mimeForExt(ext: string): string {
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

function resolveLocalAssetPath(urlPath: string): string | null {
  if (urlPath.startsWith("/api/brand-assets/")) {
    const file = path.basename(urlPath.slice("/api/brand-assets/".length).split("?")[0]);
    if (!SAFE_FILENAME_RE.test(file)) return null;
    const candidate = path.resolve(BRAND_UPLOAD_DIR, file);
    if (candidate.startsWith(path.resolve(BRAND_UPLOAD_DIR) + path.sep) && fs.existsSync(candidate)) {
      return candidate;
    }
    return null;
  }
  if (urlPath.startsWith("/images/")) {
    const file = path.basename(urlPath.slice("/images/".length).split("?")[0]);
    const candidate = path.resolve(PUBLIC_IMAGES_DIR, file);
    if (candidate.startsWith(path.resolve(PUBLIC_IMAGES_DIR) + path.sep) && fs.existsSync(candidate)) {
      return candidate;
    }
    return null;
  }
  return null;
}

export async function GET(req: NextRequest, context: { params: Promise<{ filename: string }> }) {
  return withApiHandler("GET /api/brand-assets/[filename]", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 240 });
    if (guardErr) return guardErr;

    const { filename } = await context.params;

    if (filename === "favicon") {
      const cfg = getServerSiteConfig();
      const targetUrl = cfg.brandAssets?.faviconUrl || cfg.logoUrl || "/images/turan-union-logo.jpg";
      if (targetUrl.startsWith("http://") || targetUrl.startsWith("https://")) {
        return NextResponse.redirect(targetUrl, 302);
      }
      const localPath =
        resolveLocalAssetPath(targetUrl) || path.join(PUBLIC_IMAGES_DIR, "turan-union-logo.jpg");
      if (!fs.existsSync(localPath)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const bytes = fs.readFileSync(localPath);
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": mimeForExt(path.extname(localPath).toLowerCase()),
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=60, must-revalidate",
        },
      });
    }

    if (!SAFE_FILENAME_RE.test(filename)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const resolved = path.resolve(BRAND_UPLOAD_DIR, path.basename(filename));
    if (!resolved.startsWith(path.resolve(BRAND_UPLOAD_DIR) + path.sep) || !fs.existsSync(resolved)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const bytes = fs.readFileSync(resolved);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": mimeForExt(path.extname(resolved).toLowerCase()),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  });
}
