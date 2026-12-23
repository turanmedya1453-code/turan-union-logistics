import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionFromRequest, hasRole, recordAuditLog, verifyEncryptedAdminRouteToken } from "@/lib/auth";
import { enforceApiSecurityGuard } from "@/lib/security";
import { buildAdminExportReport, type ReportDataset } from "@/lib/admin-reports";
import { withApiHandler } from "@/lib/api-handler";

const ALLOWED_DATASETS = new Set<ReportDataset>(["shipments", "visitors", "analytics", "quotes", "invoices", "security"]);

export async function GET(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  return withApiHandler("GET /api/ops/[token]/export", req, async () => {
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

  const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase() === "pdf" ? "pdf" : "xlsx";
  const rawDataset = (req.nextUrl.searchParams.get("dataset") || "shipments").toLowerCase() as ReportDataset;
  const dataset: ReportDataset = ALLOWED_DATASETS.has(rawDataset) ? rawDataset : "shipments";
  const lang = req.nextUrl.searchParams.get("lang") || "en";

  if ((dataset === "visitors" || dataset === "analytics") && session!.role !== "admin") {
    return NextResponse.json({ error: "Super Admin privileges required for visitor exports." }, { status: 403 });
  }

  const visitorFilters = {
    country: req.nextUrl.searchParams.get("country") || undefined,
    page: req.nextUrl.searchParams.get("page") || undefined,
    device: req.nextUrl.searchParams.get("device") || undefined,
    activeOnly: req.nextUrl.searchParams.get("activeOnly") === "1",
    dateFrom: req.nextUrl.searchParams.get("dateFrom") || undefined,
    dateTo: req.nextUrl.searchParams.get("dateTo") || undefined,
  };

  recordAuditLog({
    actorUserId: session!.uid,
    actorEmail: session!.email,
    action: "EXPORT_ADMIN_REPORT",
    targetType: dataset,
    details: { format, ...visitorFilters },
    ipAddress: getClientIp(req),
  });

  const report = buildAdminExportReport({
    dataset,
    format,
    actorEmail: session!.email,
    lang,
    visitorFilters,
  });

  return new NextResponse(new Uint8Array(report.buffer), {
    status: 200,
    headers: {
      "Content-Type": report.contentType,
      "Content-Disposition": `attachment; filename="${report.filename}"`,
      "Cache-Control": "no-store",
    },
  });
  });
}
