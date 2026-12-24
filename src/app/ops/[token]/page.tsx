import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getSession, hasRole, isIpBlocked, recordSecurityAlert, verifyEncryptedAdminRouteToken } from "@/lib/auth";
import { isAdminIpAllowed } from "@/lib/security";
import AdminLoginClient from "@/components/ops/AdminLoginClient";
import AdminDashboardClient from "@/components/ops/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Operations Gateway",
  robots: { index: false, follow: false },
};

export default async function EncryptedAdminPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const hdrs = await headers();
  const ip =
    hdrs.get("cf-connecting-ip")?.trim() ||
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip")?.trim() ||
    "127.0.0.1";

  if (isIpBlocked(ip) || !isAdminIpAllowed(ip)) {
    notFound();
  }

  if (!verifyEncryptedAdminRouteToken(token)) {
    recordSecurityAlert({
      severity: "high",
      alertType: "INVALID_ADMIN_URL_PROBE",
      ipAddress: ip,
      path: `/ops/${token.slice(0, 12)}...`,
      details: "Attempted access to encrypted admin route with invalid/tampered token.",
    });
    notFound();
  }

  const session = await getSession();
  if (!hasRole(session, ["admin", "dispatcher"])) {
    return <AdminLoginClient adminToken={token} />;
  }

  return <AdminDashboardClient adminToken={token} />;
}
