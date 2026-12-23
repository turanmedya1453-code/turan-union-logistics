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

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads", "trucks");
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 10;

function detectImageExt(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a) return "png";
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60, isAdminRoute: true });
  if (guardErr) return guardErr;

  const { token } = await context.params;
  if (!verifyEncryptedAdminRouteToken(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const session = getSessionFromRequest(req);
  if (!hasRole(session, ["admin", "dispatcher"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form upload." }, { status: 400 });
  }

  const fileEntries = form.getAll("files").filter((v): v is File => v instanceof File && v.size > 0);
  if (fileEntries.length === 0) {
    return NextResponse.json({ error: "No image files provided." }, { status: 400 });
  }
  if (fileEntries.length > MAX_FILES) {
    return NextResponse.json({ error: `Maximum ${MAX_FILES} photos per upload.` }, { status: 400 });
  }

  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  const uploadedUrls: string[] = [];
  for (const file of fileEntries) {
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: `File "${file.name}" exceeds 5MB limit.` }, { status: 400 });
    }
    const arrayBuffer = await file.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);
    const ext = detectImageExt(buf);
    if (!ext) {
      return NextResponse.json(
        { error: `File "${file.name}" is not a valid JPEG, PNG, or WebP image.` },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}.${ext}`;
    const dest = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(dest, buf);
    uploadedUrls.push(`/api/uploads/trucks/${filename}`);
  }

  const ip = getClientIp(req);
  recordAuditLog({
    actorUserId: session!.uid,
    actorEmail: session!.email,
    action: "UPLOAD_TRUCK_MEDIA",
    targetType: "truck_media",
    targetId: String(uploadedUrls.length),
    details: { files: uploadedUrls },
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true, files: uploadedUrls }, { status: 201 });
}
