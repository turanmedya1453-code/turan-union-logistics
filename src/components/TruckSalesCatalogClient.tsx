"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Truck,
  MapPin,
  Gauge,
  Fuel,
  Settings2,
  Calendar,
  Cpu,
  Star,
  ArrowRight,
  RotateCcw,
  Phone,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  DollarSign,
  CheckCircle2,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";
import type { TruckListing } from "@/lib/truck-listings";

interface Facets {
  makes: string[];
  models: string[];
  locations: string[];
  fuelTypes: string[];
}

interface Props {
  initialListings: TruckListing[];
  initialFacets: Facets;
}

function StatusBadge({ status, tr }: { status: TruckListing["status"]; tr: (s: string) => string }) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        {tr("Active")}
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
        {tr("Pending")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
      {tr("Sold")}
    </span>
  );
}

function TruckCard({ item, tr }: { item: TruckListing; tr: (s: string) => string }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const photos = item.photos.length > 0 ? item.photos : [];
  const activePhoto = photos[photoIdx] || null;

  return (
    <article className="enterprise-card rounded-3xl overflow-hidden flex flex-col justify-between bg-white group">
      <div>
        {/* Photo Header */}
        <div className="relative h-56 bg-[#F4F8FC] overflow-hidden border-b border-[#E2ECF7]">
          {activePhoto ? (
            <img
              src={activePhoto}
              alt={item.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#1769D2]/45">
              <Truck className="w-12 h-12" />
              <span className="text-[11px] font-semibold mt-1">{item.make} {item.model}</span>
            </div>
          )}

          {/* Top badges */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={item.status} tr={tr} />
            {item.featured && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#1769D2] text-white shadow-sm">
                <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                {tr("Featured")}
              </span>
            )}
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.preventDefault();
                  setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#102B50] flex items-center justify-center shadow-sm hover:bg-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.preventDefault();
                  setPhotoIdx((i) => (i + 1) % photos.length);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-[#102B50] flex items-center justify-center shadow-sm hover:bg-white"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="absolute bottom-2.5 right-3 px-2.5 py-0.5 rounded-full bg-[#102B50]/85 text-white text-[10px] font-bold">
                {photoIdx + 1} / {photos.length}
              </span>
            </>
          )}
        </div>

        {/* Title & Price */}
        <div className="p-5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1769D2]">
                {item.make} · {item.model}
              </div>
              <h3 className="text-lg font-extrabold text-[#102B50] leading-snug mt-0.5 group-hover:text-[#1769D2] transition-colors">
                {item.title}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl font-extrabold text-[#102B50] tabular-nums">
                ${item.price_usd.toLocaleString()}
              </div>
              <div className="text-[10px] font-semibold text-[#202B38]/55 uppercase">USD</div>
            </div>
          </div>

          {/* Structured 8-Field Truck Specs Grid */}
          <div className="mt-4 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Year")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.year}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <Gauge className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Mileage")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.mileage.toLocaleString()} mi</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Engine")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.engine}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <Settings2 className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Transmission")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.transmission}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <Fuel className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Fuel Type")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.fuel_type}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#1769D2] shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-[#202B38]/60">{tr("Location")}</div>
                <div className="font-bold text-[#102B50] truncate">{item.location}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer CTAs */}
      <div className="p-5 pt-3 border-t border-[#F0F5FB] flex flex-wrap items-center gap-2.5">
        <FeatureGate controlKey="btn_truck_sales_contact" variant="compact" className="w-full">
          <>
            <Link
              href={`/trucks-for-sale/${item.slug}`}
              className="btn-shimmer flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm"
            >
              {tr("View Details")} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={`/trucks-for-sale/${item.slug}#contact-seller`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#CBDDF2] hover:bg-[#F4F8FC] text-[#102B50] text-xs font-bold"
            >
              <Phone className="w-3.5 h-3.5 text-[#1769D2]" />
              {tr("Contact Seller")}
            </Link>
          </>
        </FeatureGate>
      </div>
    </article>
  );
}

export default function TruckSalesCatalogClient({ initialListings, initialFacets }: Props) {
  const { tr, lang } = useLanguage();
  const [listings, setListings] = useState<TruckListing[]>(initialListings);
  const [facets, setFacets] = useState<Facets>(initialFacets);
  const [loading, setLoading] = useState(false);

  const [sellOpen, setSellOpen] = useState(false);
  const [sellSubmitting, setSellSubmitting] = useState(false);
  const [sellSuccessId, setSellSuccessId] = useState<number | null>(null);
  const [sellError, setSellError] = useState("");
  const [sellForm, setSellForm] = useState({
    sellerName: "",
    sellerEmail: "",
    sellerPhone: "",
    companyName: "",
    make: "",
    model: "",
    year: "2023",
    mileage: "240000",
    askingPriceUsd: "98000",
    location: "",
    vin: "",
    engine: "",
    transmission: "",
    fuelType: "Diesel",
    conditionNotes: "",
    website_url: "",
  });

  async function handleSellTruckSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSellSubmitting(true);
    setSellError("");
    try {
      const idemKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const res = await fetch("/api/trucks-for-sale/sell", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          ...sellForm,
          year: Number(sellForm.year),
          mileage: Number(sellForm.mileage),
          askingPriceUsd: Number(sellForm.askingPriceUsd),
          sourcePage: typeof window !== "undefined" ? window.location.pathname : "/trucks-for-sale",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; id?: number; error?: string };
      if (!res.ok) {
        setSellError(json.error || "Could not submit truck listing request.");
      } else {
        setSellSuccessId(json.id || 1);
        setSellForm({
          sellerName: "",
          sellerEmail: "",
          sellerPhone: "",
          companyName: "",
          make: "",
          model: "",
          year: "2023",
          mileage: "240000",
          askingPriceUsd: "98000",
          location: "",
          vin: "",
          engine: "",
          transmission: "",
          fuelType: "Diesel",
          conditionNotes: "",
          website_url: "",
        });
      }
    } catch {
      setSellError("Network error submitting your truck details.");
    } finally {
      setSellSubmitting(false);
    }
  }

  const [q, setQ] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState("");
  const [minYear, setMinYear] = useState("");
  const [maxYear, setMaxYear] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (q.trim()) sp.set("q", q.trim());
        if (make) sp.set("make", make);
        if (model.trim()) sp.set("model", model.trim());
        if (location.trim()) sp.set("location", location.trim());
        if (status) sp.set("status", status);
        if (minYear.trim()) sp.set("minYear", minYear.trim());
        if (maxYear.trim()) sp.set("maxYear", maxYear.trim());
        if (minPrice.trim()) sp.set("minPrice", minPrice.trim());
        if (maxPrice.trim()) sp.set("maxPrice", maxPrice.trim());
        if (sort) sp.set("sort", sort);

        const res = await fetch(`/api/trucks-for-sale?${sp.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as { listings: TruckListing[]; facets: Facets };
          setListings(json.listings || []);
          if (json.facets) setFacets(json.facets);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, make, model, location, status, minYear, maxYear, minPrice, maxPrice, sort]);

  function resetFilters() {
    setQ("");
    setMake("");
    setModel("");
    setLocation("");
    setStatus("");
    setMinYear("");
    setMaxYear("");
    setMinPrice("");
    setMaxPrice("");
    setSort("featured");
  }

  const featuredListings = listings.filter((l) => l.featured && l.status !== "sold");

  return (
    <div className="bg-white text-[#202B38] min-h-screen">
      {/* Clean White & Blue Header */}
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DCE8F5] text-xs font-bold text-[#1769D2] mb-4">
                <Truck className="w-3.5 h-3.5" />
                {tr("Enterprise Commercial Truck Sales")}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#102B50] tracking-tight">
                {tr("Verified Heavy-Duty Tractors & Fleet Inventory.")}
              </h1>
              <p className="mt-3 text-base text-[#202B38]/75 leading-relaxed">
                {tr("Browse inspected Class-8 semi-trucks with complete maintenance history, transparent pricing, and direct fleet sales consultation.")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-2xl bg-white border border-[#DCE8F5] text-xs font-bold text-[#102B50] shadow-xs">
                <span className="text-[#1769D2] text-base font-extrabold mr-1.5">{listings.length}</span>
                {tr("Listings Shown")}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSellSuccessId(null);
                  setSellOpen((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <DollarSign className="w-3.5 h-3.5" />
                {lang === "tr" ? "Truck'ını Sat" : lang === "ru" ? "Продать тягач" : "Sell Your Truck"}
              </button>
              <Link
                href="/contact"
                className="btn-shimmer inline-flex items-center gap-2 px-5 py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm"
              >
                <Phone className="w-3.5 h-3.5" />
                {tr("Contact Seller")}
              </Link>
            </div>
          </div>

          {/* Expandable Sell-Your-Truck CRM Intake Drawer */}
          {sellOpen && (
            <div className="mt-6 p-6 rounded-3xl bg-white border-2 border-amber-300/80 shadow-md space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-[#E2ECF7] pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-600">
                    <DollarSign className="w-4 h-4" />
                    {lang === "tr" ? "FİLO ALIM & İLAN BAŞVURUSU" : lang === "ru" ? "ПРОДАЖА КОММЕРЧЕСКОГО ТЯГАЧА" : "SELL OR CONSIGN YOUR TRUCK"}
                  </div>
                  <h2 className="text-xl font-extrabold text-[#102B50] mt-1">
                    {lang === "tr"
                      ? "Tır / Çekici Satmak İstiyorum — Doğrudan CRM & İlan Masasına Gönder"
                      : lang === "ru"
                        ? "Отправьте параметры тягача в нашу CRM-систему"
                        : "Submit Your Class-8 Truck Details Directly to Fleet Acquisitions"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSellOpen(false)}
                  aria-label="Close sell form"
                  className="p-2 rounded-xl bg-[#F4F8FC] text-[#102B50] hover:bg-[#EAF2FB]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {sellSuccessId ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-extrabold text-sm">
                      {lang === "tr"
                        ? `Truck Satış Talebiniz (#${sellSuccessId}) CRM & İlan Masasına Kaydedildi!`
                        : lang === "ru"
                          ? `Заявка #${sellSuccessId} сохранена в CRM и передана менеджеру!`
                          : `Truck Sell Request (#${sellSuccessId}) Logged in Truck Listings CRM!`}
                    </div>
                    <p>
                      {lang === "tr"
                        ? "Araç bilgileriniz inceleme için otomatik olarak Truck Listings bölümüne taslak olarak aktarıldı. Uzman ekibimiz sizinle iletişime geçecektir."
                        : "Our fleet acquisitions team received your truck specifications and staged your unit for review."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSellSuccessId(null)}
                      className="mt-2 font-bold text-[#1769D2] underline"
                    >
                      {lang === "tr" ? "Başka bir araç ekle" : "Submit another unit"}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSellTruckSubmit} className="space-y-4">
                  <input type="text" tabIndex={-1} autoComplete="off" value={sellForm.website_url} onChange={(e) => setSellForm({ ...sellForm, website_url: e.target.value })} className="hidden" aria-hidden="true" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <input required value={sellForm.sellerName} onChange={(e) => setSellForm({ ...sellForm, sellerName: e.target.value })} placeholder={lang === "tr" ? "Ad Soyad *" : "Seller Full Name *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required type="email" value={sellForm.sellerEmail} onChange={(e) => setSellForm({ ...sellForm, sellerEmail: e.target.value })} placeholder={lang === "tr" ? "E-posta *" : "Email *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required type="tel" value={sellForm.sellerPhone} onChange={(e) => setSellForm({ ...sellForm, sellerPhone: e.target.value })} placeholder={lang === "tr" ? "Telefon *" : "Phone *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input value={sellForm.companyName} onChange={(e) => setSellForm({ ...sellForm, companyName: e.target.value })} placeholder={lang === "tr" ? "Şirket Adı" : "Company Name"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />

                    <input required value={sellForm.make} onChange={(e) => setSellForm({ ...sellForm, make: e.target.value })} placeholder={lang === "tr" ? "Marka (ör. Freightliner) *" : "Make *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required value={sellForm.model} onChange={(e) => setSellForm({ ...sellForm, model: e.target.value })} placeholder={lang === "tr" ? "Model (ör. Cascadia) *" : "Model *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required type="number" min={1985} max={2030} value={sellForm.year} onChange={(e) => setSellForm({ ...sellForm, year: e.target.value })} placeholder={lang === "tr" ? "Yıl *" : "Year *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required type="number" min={0} value={sellForm.mileage} onChange={(e) => setSellForm({ ...sellForm, mileage: e.target.value })} placeholder={lang === "tr" ? "Mil / KM *" : "Mileage *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />

                    <input required type="number" min={500} value={sellForm.askingPriceUsd} onChange={(e) => setSellForm({ ...sellForm, askingPriceUsd: e.target.value })} placeholder={lang === "tr" ? "Talep Edilen Fiyat USD *" : "Asking Price USD *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input required value={sellForm.location} onChange={(e) => setSellForm({ ...sellForm, location: e.target.value })} placeholder={lang === "tr" ? "Konum (Şehir, Eyalet) *" : "Location (City, State) *"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input value={sellForm.vin} onChange={(e) => setSellForm({ ...sellForm, vin: e.target.value })} placeholder="VIN" className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                    <input value={sellForm.engine} onChange={(e) => setSellForm({ ...sellForm, engine: e.target.value })} placeholder={lang === "tr" ? "Motor (ör. Detroit DD15)" : "Engine (e.g. DD15)"} className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7]" />
                  </div>

                  <textarea
                    required
                    rows={3}
                    value={sellForm.conditionNotes}
                    onChange={(e) => setSellForm({ ...sellForm, conditionNotes: e.target.value })}
                    placeholder={
                      lang === "tr"
                        ? "Truck genel durumu, bakım geçmişi, lastikler, vites ve satış detayları *"
                        : "Condition notes, maintenance records, transmission, tires, and asking terms *"
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
                  />

                  {sellError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                      {sellError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={sellSubmitting}
                      className="btn-shimmer px-6 py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm disabled:opacity-60"
                    >
                      {sellSubmitting
                        ? "..."
                        : lang === "tr"
                          ? "Truck İlan & Satış Talebini Gönder"
                          : lang === "ru"
                            ? "Отправить заявку на продажу"
                            : "Submit Truck to Acquisitions"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Search & Multi-Criteria Filter Panel */}
          <div className="mt-8 p-5 rounded-3xl bg-white border border-[#D4E4F7] shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102B50]">
                <SlidersHorizontal className="w-4 h-4 text-[#1769D2]" />
                {tr("Search & Filter Inventory")}
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] hover:bg-[#EAF2FB] text-xs font-bold text-[#102B50]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#1769D2]" />
                {tr("Reset Filters")}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tr("Search by make, model, engine, location or VIN...")}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs focus:outline-none focus:border-[#1769D2]"
                />
              </div>

              <select
                value={make}
                onChange={(e) => setMake(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs bg-white font-semibold text-[#102B50]"
              >
                <option value="">{tr("All Makes")}</option>
                {facets.makes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={tr("Model")}
                list="truck-model-options"
                className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs focus:outline-none focus:border-[#1769D2]"
              />
              <datalist id="truck-model-options">
                {facets.models.map((mod) => (
                  <option key={mod} value={mod} />
                ))}
              </datalist>

              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={tr("Location")}
                list="truck-location-options"
                className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs focus:outline-none focus:border-[#1769D2]"
              />
              <datalist id="truck-location-options">
                {facets.locations.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={tr("Min Price")}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={tr("Max Price")}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
              />
              <input
                type="number"
                value={minYear}
                onChange={(e) => setMinYear(e.target.value)}
                placeholder={tr("Min Year")}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
              />
              <input
                type="number"
                value={maxYear}
                onChange={(e) => setMaxYear(e.target.value)}
                placeholder={tr("Max Year")}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white font-semibold text-[#102B50]"
              >
                <option value="">{tr("All Statuses")}</option>
                <option value="active">{tr("Active")}</option>
                <option value="pending">{tr("Pending")}</option>
                <option value="sold">{tr("Sold")}</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-[#F4F8FC] font-bold text-[#102B50]"
              >
                <option value="featured">{tr("Featured")}</option>
                <option value="price_asc">{tr("Price")}: ↑</option>
                <option value="price_desc">{tr("Price")}: ↓</option>
                <option value="year_desc">{tr("Year")}: ↓</option>
                <option value="mileage_asc">{tr("Mileage")}: ↑</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Grid */}
      <section className="max-w-7xl mx-auto px-6 py-12 space-y-12">
        {featuredListings.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1769D2]">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {tr("Featured Inventory")}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredListings.map((item) => (
                <TruckCard key={`feat-${item.id}`} item={item} tr={tr} />
              ))}
            </div>
          </div>
        )}

        <div>
          {loading && (
            <div className="mb-4 text-xs font-semibold text-[#1769D2]">
              Updating database inventory...
            </div>
          )}

          {listings.length === 0 ? (
            <div className="enterprise-card rounded-3xl p-12 text-center max-w-2xl mx-auto bg-[#F4F8FC]/60">
              <div className="w-14 h-14 rounded-2xl blue-accent-gradient text-white flex items-center justify-center mx-auto mb-4 shadow-md">
                <Truck className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-[#102B50]">
                {q || make || model || location || status || minPrice || maxPrice || minYear || maxYear
                  ? tr("No matching truck listings found.")
                  : tr("No active truck listings are currently published in our inventory.")}
              </h2>
              <p className="text-xs sm:text-sm text-[#202B38]/70 mt-2 leading-relaxed">
                {tr("Verified Heavy-Duty Tractors & Fleet Inventory.")}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {(q || make || model || location || status || minPrice || maxPrice || minYear || maxYear) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 rounded-xl bg-white border border-[#CBDDF2] text-xs font-bold text-[#102B50]"
                  >
                    {tr("Reset Filters")}
                  </button>
                )}
                <Link
                  href="/contact"
                  className="btn-shimmer px-5 py-2.5 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm"
                >
                  {tr("Contact Seller")}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((item) => (
                <TruckCard key={item.id} item={item} tr={tr} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
