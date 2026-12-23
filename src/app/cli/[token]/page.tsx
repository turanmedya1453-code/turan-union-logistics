import { notFound } from "next/navigation";
import { getSession, hasRole, verifyEncryptedCustomerRouteToken } from "@/lib/auth";
import CustomerLoginView from "@/components/portals/CustomerLoginView";
import CustomerPortalView from "@/components/portals/CustomerPortalView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Client Operations Gateway",
  robots: { index: false, follow: false },
};

export default async function EncryptedCustomerPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (!verifyEncryptedCustomerRouteToken(token)) {
    notFound();
  }

  const session = await getSession();
  if (!hasRole(session, ["customer"])) {
    return <CustomerLoginView portalToken={token} />;
  }

  return <CustomerPortalView />;
}
