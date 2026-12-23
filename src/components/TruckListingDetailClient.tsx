"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Truck,
  MapPin,
  Gauge,
  Cpu,
  Settings2,
  Fuel,
  Calendar,
  Star,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";
import type { TruckListing } from "@/lib/truck-listings";

interface Props {
  listing: TruckListing;
  related: TruckListing[];
}

export default function TruckListingDetailClient({ listing, related }: Props) {
  const { tr } = useLanguage();
  const photos = listing.photos;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [buyerForm, setBuyerForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    message: `Interested in ${listing.title} ($${listing.price_usd.toLocaleString()}). Please share inspection records and purchasing terms.`,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitOk, setSubmitOk] = useState(false);
  const [submitErr, setSubmitErr] = useState("");

  async function handleContactSeller(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitErr("");
    try {
      const idemKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          sourcePage: typeof window !== "undefined" ? window.location.pathname : `/trucks-for-sale/${listing.slug}`,
          serviceSlug: listing.slug,
          crmCategory: "truck_buy_inquiry",
          name: buyerForm.name,
          email: buyerForm.email,
          phone: buyerForm.phone,
          company: buyerForm.company,
          message: `[Truck Listing #${listing.id} — ${listing.title} (${listing.location})] ${buyerForm.message}`,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSubmitErr(json.error || "Could not send inquiry.");
      } else {
        setSubmitOk(true);
      }
    } catch {
      setSubmitErr("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  const activePhoto = photos[selectedIdx] || null;

  const specRows = [
    { label: tr("Make"), value: listing.make, icon: Truck },
    { label: tr("Model"), value: listing.model, icon: Truck },
    { label: tr("Year"), value: String(listing.year), icon: Calendar },
    { label: tr("Mileage"), value: `${listing.mileage.toLocaleString()} mi`, icon: Gauge },
    { label: tr("Engine"), value: listing.engine, icon: Cpu },
    { label: tr("Transmission"), value: listing.transmission, icon: Settings2 },
    { label: tr("Fuel Type"), value: listing.fuel_type, icon: Fuel },
    { label: tr("Location"), value: listing.location, icon: MapPin },
    ...(listing.horsepower ? [{ label: "Horsepower", value: `${listing.horsepower} HP`, icon: Cpu }] : []),
    ...(listing.sleeper_type ? [{ label: "Sleeper", value: listing.sleeper_type, icon: Truck }] : []),
    ...(listing.axle_config ? [{ label: "Axle Config", value: listing.axle_config, icon: Settings2 }] : []),
    ...(listing.exterior_color ? [{ label: "Exterior Color", value: listing.exterior_color, icon: Truck }] : []),
    ...(listing.vin ? [{ label: "VIN", value: listing.vin, icon: ShieldCheck }] : []),
  ];

  return (
    <div className="bg-white text-[#202B38] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/trucks-for-sale"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#102B50] hover:bg-[#EAF2FB]"
          >
            <ArrowLeft className="w-4 h-4 text-[#1769D2]" />
            {tr("Back to Trucks for Sale")}
          </Link>

          <div className="flex items-center gap-2">
            {listing.featured && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1769D2] text-white text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                {tr("Featured")}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                listing.status === "active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : listing.status === "pending"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-red-50 text-red-700 border-red-200"
              }`}
            >
              {tr(listing.status === "active" ? "Active" : listing.status === "pending" ? "Pending" : "Sold")}
            </span>
          </div>
        </div>

        {/* Main 2-Column Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Photo Gallery + Specs + Description */}
          <div className="lg:col-span-8 space-y-8">
            {/* Gallery */}
            <div className="enterprise-card rounded-3xl overflow-hidden bg-white p-4 space-y-3">
              <div className="relative h-[300px] sm:h-[440px] rounded-2xl overflow-hidden bg-[#F4F8FC] border border-[#E2ECF7]">
                {activePhoto ? (
                  <img
                    src={activePhoto}
                    alt={`${listing.title} photo ${selectedIdx + 1}`}
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-full object-cover cursor-zoom-in"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#1769D2]/40">
                    <Truck className="w-16 h-16" />
                    <span className="text-xs font-semibold mt-2">{listing.title}</span>
                  </div>
                )}

                {activePhoto && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#102B50]/85 text-white text-xs font-bold backdrop-blur-sm"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    {selectedIdx + 1} / {photos.length}
                  </button>
                )}

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedIdx((i) => (i - 1 + photos.length) % photos.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#102B50] flex items-center justify-center shadow-md hover:bg-white"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIdx((i) => (i + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#102B50] flex items-center justify-center shadow-md hover:bg-white"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {photos.map((photo, idx) => (
                    <button
                      key={`${photo}-${idx}`}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`h-16 sm:h-20 rounded-xl overflow-hidden border-2 transition-all ${
                        selectedIdx === idx ? "border-[#1769D2] scale-[1.02]" : "border-[#E2ECF7] opacity-80 hover:opacity-100"
                      }`}
                    >
                      <img src={photo} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Technical Specifications */}
            <div className="enterprise-card rounded-3xl p-6 space-y-5">
              <h2 className="text-xl font-extrabold text-[#102B50]">{tr("Technical Specifications")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {specRows.map((row) => (
                  <div key={row.label} className="p-3.5 rounded-2xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] shrink-0">
                      <row.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#202B38]/60">{row.label}</div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#102B50] break-words">{row.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Vehicle Description */}
            <div className="enterprise-card rounded-3xl p-6 space-y-3">
              <h2 className="text-xl font-extrabold text-[#102B50]">{tr("Vehicle Description")}</h2>
              <p className="text-sm text-[#202B38]/85 leading-relaxed whitespace-pre-line">{listing.description}</p>
            </div>
          </div>

          {/* Right Sticky Seller & Purchase Inquiry Card */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="enterprise-card rounded-3xl p-6 space-y-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1769D2]">
                  {listing.make} · {listing.model}
                </div>
                <h1 className="text-2xl font-extrabold text-[#102B50] mt-1">{listing.title}</h1>
                <div className="mt-3 text-3xl font-extrabold text-[#1769D2] tabular-nums">
                  ${listing.price_usd.toLocaleString()}{" "}
                  <span className="text-xs font-bold text-[#202B38]/60">USD</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-2.5 text-xs">
                <div className="font-extrabold text-[#102B50]">{listing.seller_name}</div>
                <a href={`tel:${listing.seller_phone}`} className="flex items-center gap-2 font-bold text-[#1769D2] hover:underline">
                  <Phone className="w-3.5 h-3.5" /> {listing.seller_phone}
                </a>
                <a href={`mailto:${listing.seller_email}`} className="flex items-center gap-2 font-bold text-[#102B50] hover:text-[#1769D2]">
                  <Mail className="w-3.5 h-3.5 text-[#1769D2]" /> {listing.seller_email}
                </a>
              </div>

              <FeatureGate controlKey="btn_truck_sales_contact" variant="card">
                <form id="contact-seller" onSubmit={handleContactSeller} className="space-y-3 pt-2 border-t border-[#E2ECF7]">
                <h3 className="text-sm font-extrabold text-[#102B50]">{tr("Contact Seller")}</h3>
                {submitOk ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Inquiry received! Our fleet sales specialist will contact you shortly.</span>
                  </div>
                ) : (
                  <>
                    {submitErr && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                        {submitErr}
                      </div>
                    )}
                    <input
                      required
                      value={buyerForm.name}
                      onChange={(e) => setBuyerForm({ ...buyerForm, name: e.target.value })}
                      placeholder={tr("Full Name")}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
                    />
                    <input
                      required
                      type="email"
                      value={buyerForm.email}
                      onChange={(e) => setBuyerForm({ ...buyerForm, email: e.target.value })}
                      placeholder="Email"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
                    />
                    <input
                      value={buyerForm.phone}
                      onChange={(e) => setBuyerForm({ ...buyerForm, phone: e.target.value })}
                      placeholder="Phone"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
                    />
                    <textarea
                      required
                      rows={3}
                      value={buyerForm.message}
                      onChange={(e) => setBuyerForm({ ...buyerForm, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-shimmer w-full py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-md disabled:opacity-60"
                    >
                      {submitting ? "Sending..." : tr("Send Purchase Inquiry")}
                    </button>
                  </>
                )}
              </form>
              </FeatureGate>
            </div>
          </aside>
        </div>

        {/* Related Trucks */}
        {related.length > 0 && (
          <section className="pt-6 border-t border-[#E2ECF7] space-y-5">
            <h2 className="text-xl font-extrabold text-[#102B50]">{tr("Trucks for Sale")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((r) => (
                <Link key={r.id} href={`/trucks-for-sale/${r.slug}`} className="enterprise-card rounded-2xl overflow-hidden bg-white group">
                  <div className="h-40 bg-[#F4F8FC] overflow-hidden">
                    {r.photos[0] ? (
                      <img src={r.photos[0]} alt={r.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#1769D2]/40">
                        <Truck className="w-10 h-10" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs font-bold text-[#1769D2]">${r.price_usd.toLocaleString()}</div>
                    <div className="text-sm font-extrabold text-[#102B50] mt-0.5">{r.title}</div>
                    <div className="text-xs text-[#202B38]/65 mt-1">{r.mileage.toLocaleString()} mi · {r.location}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activePhoto && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#102B50]/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white text-[#102B50] flex items-center justify-center shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activePhoto}
            alt={listing.title}
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl max-h-[85vh] w-full object-contain rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
