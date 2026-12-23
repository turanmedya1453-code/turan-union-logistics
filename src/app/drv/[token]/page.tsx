import { notFound } from "next/navigation";
import { getSession, hasRole, verifyEncryptedDriverRouteToken } from "@/lib/auth";
import DriverLoginView from "@/components/portals/DriverLoginView";
import DriverPortalView from "@/components/portals/DriverPortalView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Driver Dispatch Gateway",
  robots: { index: false, follow: false },
};

export default async function EncryptedDriverPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (!verifyEncryptedDriverRouteToken(token)) {
    notFound();
  }

  const session = await getSession();
  if (!hasRole(session, ["driver"])) {
    return <DriverLoginView portalToken={token} />;
  }

  return <DriverPortalView />;
}
