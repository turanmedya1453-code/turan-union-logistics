import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  getClientIp,
  getSessionFromRequest,
  hasRole,
  recordAuditLog,
  verifyEncryptedAdminRouteToken,
} from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";

const BRAND_UPLOAD_DIR = path.join(process.cwd(), "data", "uploads", "brand");
const MAX_BYTES = 8 * 1024 * 1024;
const SAFE_FILENAME_RE = /^[a-z0-9-]+\.(jpg|png|webp)$/i;

const BUILTIN_GALLERY = [
  { label: "Kurumsal Logo (Varsayılan)", url: "/images/turan-union-logo.jpg", builtIn: true },
  { label: "Hero Yarı Römork Tır", url: "/images/hero-semi-truck.jpg", builtIn: true },
  { label: "Filo Terminali", url: "/images/fleet-terminal.jpg", builtIn: true },
  { label: "Reefer Soğuk Zincir Tır", url: "/images/reefer-cold-chain.jpg", builtIn: true },
  { label: "Last-Mile Kamyonet", url: "/images/last-mile-delivery.jpg", builtIn: true },
  { label: "Sınır Ötesi Koridor Tır", url: "/images/cross-border-corridor.jpg", builtIn: true },
  { label: "Lojistik Depo", url: "/images/warehouse-distribution.jpg", builtIn: true },
];

function detectImageExt(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a
  ) {
    return "png";
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

function authorize(req: NextRequest, token: string) {
  if (!verifyEncryptedAdminRouteToken(token)) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  const session = getSessionFromRequest(req);
  if (!hasRole(session, ["admin", "dispatcher"])) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session: session! };
}

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 90, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  const auth = authorize(req, token);
  if (auth.error) return auth.error;

  const uploaded: Array<{
    filename: string;
    url: string;
    sizeBytes: number;
    updatedAt: string;
    builtIn: false;
  }> = [];

  if (fs.existsSync(BRAND_UPLOAD_DIR)) {
    const entries = fs.readdirSync(BRAND_UPLOAD_DIR);
    for (const entry of entries) {
      if (!SAFE_FILENAME_RE.test(entry)) continue;
      const fullPath = path.join(BRAND_UPLOAD_DIR, entry);
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        uploaded.push({
          filename: entry,
          url: `/api/brand-assets/${entry}`,
          sizeBytes: stat.size,
          updatedAt: stat.mtime.toISOString(),
          builtIn: false,
        });
      } catch {
        // skip unreadable entries
      }
    }
    uploaded.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }

  return NextResponse.json({
    ok: true,
    uploaded,
    builtIn: BUILTIN_GALLERY,
  });
}

export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  const auth = authorize(req, token);
  if (auth.error) return auth.error;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form upload." }, { status: 400 });
  }

  const slot = String(form.get("slot") || "brand")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28) || "brand";

  const file = form.get("file");
  if (!(file instanceof File) || file.size <= 0) {
    return NextResponse.json({ error: "Lütfen bir görsel dosyası seçin (JPG, PNG veya WebP)." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Dosya boyutu 8 MB sınırını aşıyor." }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExt(buf);
  if (!ext) {
    return NextResponse.json(
      { error: "Desteklenmeyen dosya formatı. Sadece gerçek JPEG, PNG veya WebP yükleyebilirsiniz." },
      { status: 400 }
    );
  }

  if (!fs.existsSync(BRAND_UPLOAD_DIR)) {
    fs.mkdirSync(BRAND_UPLOAD_DIR, { recursive: true });
  }

  const filename = `${slot}-${crypto.randomUUID().slice(0, 12)}.${ext}`;
  const dest = path.join(BRAND_UPLOAD_DIR, filename);
  fs.writeFileSync(dest, buf);

  const url = `/api/brand-assets/${filename}`;
  recordAuditLog({
    actorUserId: auth.session.uid,
    actorEmail: auth.session.email,
    action: "UPLOAD_BRAND_ASSET",
    targetType: "brand_asset",
    targetId: filename,
    details: { slot, url, sizeBytes: buf.length },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, url, filename, sizeBytes: buf.length }, { status: 201 });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  const auth = authorize(req, token);
  if (auth.error) return auth.error;

  const filename = req.nextUrl.searchParams.get("filename")?.trim() || "";
  if (!SAFE_FILENAME_RE.test(filename)) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const resolved = path.resolve(BRAND_UPLOAD_DIR, path.basename(filename));
  if (!resolved.startsWith(path.resolve(BRAND_UPLOAD_DIR) + path.sep) || !fs.existsSync(resolved)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  fs.unlinkSync(resolved);
  recordAuditLog({
    actorUserId: auth.session.uid,
    actorEmail: auth.session.email,
    action: "DELETE_BRAND_ASSET",
    targetType: "brand_asset",
    targetId: filename,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
