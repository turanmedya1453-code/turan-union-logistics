import React from "react";
import { notFound } from "next/navigation";
import { ensureSeeded } from "@/lib/seed";
import { getPublishedTruckBySlug, queryTruckListings } from "@/lib/truck-listings";
import TruckListingDetailClient from "@/components/TruckListingDetailClient";

export const dynamic = "force-dynamic";

export default async function TruckListingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  ensureSeeded();
  const { slug } = await params;
  const listing = getPublishedTruckBySlug(slug);
  if (!listing) {
    notFound();
  }

  const related = queryTruckListings({ includeUnpublished: false })
    .filter((item) => item.id !== listing.id && item.status === "active")
    .slice(0, 3);

  return <TruckListingDetailClient listing={listing} related={related} />;
}
