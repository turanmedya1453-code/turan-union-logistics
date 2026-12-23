import React from "react";
import { ensureSeeded } from "@/lib/seed";
import { getTruckListingFacets, queryTruckListings } from "@/lib/truck-listings";
import TruckSalesCatalogClient from "@/components/TruckSalesCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Trucks for Sale | Commercial Fleet Sales",
  description:
    "Browse verified commercial semi-trucks and heavy-duty tractors for sale with full specifications, multi-photo galleries, and direct fleet sales support.",
};

export default function TrucksForSalePage() {
  ensureSeeded();
  const initialListings = queryTruckListings({ includeUnpublished: false });
  const initialFacets = getTruckListingFacets(false);

  return <TruckSalesCatalogClient initialListings={initialListings} initialFacets={initialFacets} />;
}
