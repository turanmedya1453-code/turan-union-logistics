import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { withApiHandler } from "@/lib/api-handler";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiHandler("GET /api/customer/documents/[id]", req, async () => {
    const guardErr = enforceApiSecurityGuard(req, { maxPerMin: 60 });
    if (guardErr) return guardErr;

    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const docId = Number(id);
    if (!Number.isFinite(docId)) {
      return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
    }

    const db = getDb();
    const doc = db
      .prepare(`
        SELECT d.*, c.user_id as owner_user_id
        FROM documents d
        LEFT JOIN customers c ON d.customer_id = c.id
        WHERE d.id = ?
      `)
      .get(docId) as
      | {
          id: number;
          file_name: string;
          mime_type: string;
          content_base64: string | null;
          owner_user_id: number | null;
        }
      | undefined;

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const allowed =
      session.role === "admin" ||
      session.role === "dispatcher" ||
      (session.role === "customer" && doc.owner_user_id === session.uid);

    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const buf = doc.content_base64 ? Buffer.from(doc.content_base64, "base64") : Buffer.from("Empty document");
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": doc.mime_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${doc.file_name.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
      },
    });
  });
}
