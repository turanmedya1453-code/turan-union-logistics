"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ArrowRight,
  Calculator,
  MapPin,
  FileText,
  ShieldCheck,
  Leaf,
  BarChart3,
  Clock,
  CheckCircle2,
  Building2,
  Lock,
  ChevronDown,
  Truck,
  Gauge,
  RotateCcw,
} from "lucide-react";
import AnimatedCounters from "@/components/AnimatedCounters";
import TruckCorridorAnimation from "@/components/TruckCorridorAnimation";
import MotionReveal from "@/components/MotionReveal";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";

export default function HomePage() {
  const router = useRouter();
  const { tr, lang } = useLanguage();
  const { siteConfig, services } = useSiteConfig();
  const [trackingInput, setTrackingInput] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroAnimKey, setHeroAnimKey] = useState(0);
  const [heroSpeed, setHeroSpeed] = useState(0);
  const [heroArrived, setHeroArrived] = useState(true);

  React.useEffect(() => {
    if (heroAnimKey === 0) return;
    setHeroArrived(false);
    setHeroSpeed(68);
    const t1 = setTimeout(() => setHeroSpeed(38), 480);
    const t2 = setTimeout(() => setHeroSpeed(12), 950);
    const t3 = setTimeout(() => {
      setHeroSpeed(0);
      setHeroArrived(true);
    }, 1400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [heroAnimKey]);

  const faqs =
    lang === "tr"
      ? [
          {
            q: "Gerçek zamanlı kargo takibi canlı GPS ve ELD donanımlarıyla nasıl entegre olur?",
            a: "Takip motorumuz Samsara, Motive ve Geotab ELD akışları için kimlik doğrulamalı bir Taşıyıcı Webhook API'si (/api/integrations/gps-webhook) sunar.",
          },
          {
            q: "Anında resmi navlun teklifi PDF'i oluşturabilir miyim?",
            a: "Evet. Akıllı Navlun Hesaplayıcımız yapılandırılabilir tarife kurallarıyla Standard, Express ve Priority ücretlerini hesaplar ve PDF teklif üretir.",
          },
          {
            q: "Sadece ABD içinde mi taşıma yapıyorsunuz? Yurt dışı veya sınır ötesi hizmet var mı?",
            a: "Turan Union Logistics yalnızca Amerika Birleşik Devletleri sınırları içinde (kıta ABD'si 48 eyalet) karayolu taşımacılığı hizmeti verir. Kanada, Meksika veya denizaşırı uluslararası taşımacılık yapılmaz.",
          },
        ]
      : lang === "ru"
        ? [
            {
              q: "Как отслеживание в реальном времени интегрируется с GPS и ELD?",
              a: "Система оснащена защищённым Webhook API (/api/integrations/gps-webhook) для Samsara, Motive и Geotab ELD.",
            },
            {
              q: "Можно ли сразу сформировать официальный расчёт в PDF?",
              a: "Да. Калькулятор фрахта рассчитывает тарифы Standard, Express и Priority и экспортирует фирменный PDF.",
            },
            {
              q: "Вы работаете только внутри США или доставляете за границу?",
              a: "Мы работаем строго и исключительно на территории США (все 48 континентальных штатов). Международные и трансграничные перевозки не выполняются.",
            },
          ]
        : [
            {
              q: "How does your real-time shipment tracking integrate with live GPS & ELD hardware?",
              a: "Our tracking engine provides an authenticated Carrier Webhook API (/api/integrations/gps-webhook) ready for Samsara, Motive, and Geotab ELD feeds, alongside driver mobile portal status updates.",
            },
            {
              q: "Can I generate an official freight quotation PDF immediately?",
              a: "Yes. Our Smart Freight Cost Calculator computes Standard, Express, and Priority rates using configurable tariff rules and exports a formatted multi-tier PDF quotation.",
            },
            {
              q: "Do you operate strictly within the United States?",
              a: "Yes. Turan Union Logistics Inc. serves only the 48 continental US states with domestic interstate trucking — we do not operate international or cross-border routes.",
            },
          ];

  function handleQuickTrack(e: React.FormEvent) {
    e.preventDefault();
    const q = trackingInput.trim();
    router.push(q ? `/tracking?number=${encodeURIComponent(q)}` : "/tracking");
  }

  return (
    <div className="bg-white text-[#202B38]">
      {/* 1. LUXURY FULL-BLEED HERO SECTION (WHITE & BLUE EDITORIAL BACKDROP WITH BRANDED FLEET + LOGO) */}
      <section className="relative overflow-hidden bg-white border-b border-[#E2ECF7]">
        {/* Mobile & Tablet Edge-to-Edge Full-Width Semi-Truck Visual Banner (Zero Boxy Stickers) */}
        <div className="lg:hidden relative w-full h-[240px] sm:h-[330px] overflow-hidden bg-[#F4F8FC]">
          <img
            key={`mob-${heroAnimKey}`}
            src={siteConfig.hero.heroImage || "/images/hero-semi-truck.jpg"}
            alt="Turan Union Logistics Inc. branded semi-truck hauling commercial freight"
            className="w-full h-full object-cover object-center animate-hero-arrive"
          />
          <div
            aria-hidden="true"
            className="hero-mobile-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 h-20"
          />
        </div>

        {/* Desktop Full-Width Seamless Luxury Semi-Truck Background */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            key={`desk-${heroAnimKey}`}
            src={siteConfig.hero.heroImage || "/images/hero-semi-truck.jpg"}
            alt="Turan Union Logistics Inc. branded semi-truck hauling commercial freight on interstate highway"
            className="hero-truck-photo w-full h-full object-cover object-[70%_55%] animate-hero-arrive"
          />
          <div aria-hidden="true" className="hero-editorial-fade absolute inset-0" />
          <div aria-hidden="true" className="hero-bottom-fade absolute inset-x-0 bottom-0 h-16" />
        </div>

        {/* Restrained Live Telemetry HUD (Desktop Top-Right, No Duplicate White Logo Sticker) */}
        <div className="hidden lg:flex items-center gap-2 absolute top-6 right-8 z-20">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#071427]/80 backdrop-blur-md border border-[#45A5FF]/25 text-[11px] font-semibold text-white/95 shadow-sm">
            <span
              className={`inline-block rounded-full h-1.5 w-1.5 ${
                heroArrived ? "bg-emerald-400" : "bg-[#45A5FF]"
              }`}
            />
            <Gauge className="w-3.5 h-3.5 text-[#7CC8FF]" />
            <span className="font-mono tabular-nums">{heroSpeed} mph</span>
            <span className="text-white/40">|</span>
            <span className="font-mono text-[10px] text-[#7CC8FF]">UNIT TU-408</span>
          </div>

          <FeatureGate controlKey="btn_hero_replay_arrival" variant="compact">
            <button
              type="button"
              onClick={() => setHeroAnimKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#071427]/80 hover:bg-[#1769D2] backdrop-blur-md border border-[#45A5FF]/25 text-[11px] font-semibold text-white shadow-sm transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-[#7CC8FF]" />
              {tr("Replay Arrival")}
            </button>
          </FeatureGate>
        </div>

        {/* Editorial Hero Foreground Content */}
        <div className="max-w-7xl mx-auto px-5 sm:px-6 relative z-10 pt-4 pb-12 sm:pt-7 sm:pb-16 lg:py-20 lg:min-h-[620px] flex items-center">
          <div className="w-full lg:max-w-[53%] animate-fade-up">
            <div className="inline-flex items-center gap-2.5 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#1769D2] mb-4">
              <span className="w-5 h-[1.5px] bg-[#45A5FF]" />
              <span>{tr(siteConfig.hero.badge)}</span>
            </div>

            <h1 className="hero-headline-adaptive text-3xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.04] tracking-[-0.03em] text-[#102B50]">
              {tr(siteConfig.hero.headline)}
            </h1>

            <p className="mt-4 sm:mt-5 text-base sm:text-[19px] font-medium text-[#202B38]/85 leading-relaxed max-w-xl">
              {tr(siteConfig.hero.subheadline)}
            </p>

            <FeatureGate controlKey="btn_hero_track_search" className="mt-7 max-w-xl">
              <form
                onSubmit={handleQuickTrack}
                className="p-1.5 rounded-2xl bg-white border border-[#D4E4F7] shadow-lg flex flex-col sm:flex-row gap-2 max-w-xl"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3">
                  <Search className="w-4 h-4 text-[#1769D2] shrink-0" />
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder={tr("Enter Tracking ID (e.g. TU-2026-XXXXX)")}
                    className="w-full py-2.5 text-sm text-[#202B38] placeholder:text-[#202B38]/45 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-sm hover:opacity-95"
                  style={{ backgroundColor: siteConfig.colors.navyPrimary }}
                >
                  {tr("Track Shipment")}
                </button>
              </form>
            </FeatureGate>

            <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <FeatureGate controlKey="nav_quote" variant="compact">
                <Link
                  href={siteConfig.hero.primaryCtaHref || "/quote"}
                  className="group inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-sm font-bold shadow-md transition-colors whitespace-nowrap"
                >
                  {tr(siteConfig.hero.primaryCtaLabel)}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </FeatureGate>
              <FeatureGate controlKey="btn_hero_secondary_track" variant="compact">
                <Link
                  href={siteConfig.hero.secondaryCtaHref || "/tracking"}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-[#CBDDF2] hover:bg-[#F4F8FC] hover:border-[#45A5FF] text-[#102B50] text-sm font-bold shadow-xs transition-colors whitespace-nowrap"
                >
                  {tr(siteConfig.hero.secondaryCtaLabel)}
                </Link>
              </FeatureGate>
              <FeatureGate controlKey="btn_apply_driver_hero" variant="compact">
                <Link
                  href="/careers/driver"
                  className="driver-cta-btn group inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-white text-sm font-extrabold tracking-wide shadow-lg whitespace-nowrap"
                >
                  <Truck className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  <span>{tr("APPLY AS A DRIVER")}</span>
                </Link>
              </FeatureGate>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#202B38]/75">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1769D2]" /> {tr("Instant PDF Quotes")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1769D2]" /> {tr("Digital BOL & POD Center")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1769D2]" /> {tr("48-State US Coverage")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {siteConfig.sections.showCounters && <AnimatedCounters />}
      {siteConfig.sections.showTruckAnimation && <TruckCorridorAnimation />}

      {siteConfig.sections.showAdvantages && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <MotionReveal className="max-w-2xl mb-12">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
                {tr("Enterprise Logistics Intelligence")}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-2 tracking-tight">
                {tr("Built Beyond Traditional Freight Brokering.")}
              </h2>
              <p className="text-base text-[#202B38]/75 mt-3 leading-relaxed">
                {tr("Every customer and dispatch workflow is engineered for speed, tariff transparency, and measurable supply chain performance.")}
              </p>
            </MotionReveal>

            <FeatureGate controlKey="btn_intelligence_cards" variant="card">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  { icon: Calculator, title: "Smart Freight Calculator", desc: "Instant rate estimation across Standard, Express, and Priority tiers using configurable tariff rules.", href: "/quote" },
                  { icon: MapPin, title: "Interactive Route Intelligence", desc: "Corridor distance, travel duration, checkpoint visibility, and disruption feed readiness.", href: "/tracking" },
                  { icon: FileText, title: "PDF Quote & Document Center", desc: "Download formatted PDF quotations and manage Bills of Lading, PODs, and invoices online.", href: "/quote" },
                  { icon: Leaf, title: "Carbon Footprint Analytics", desc: "EPA SmartWay CO₂ estimates per shipment with aerodynamic and consolidation reduction paths.", href: "/quote#carbon" },
                  { icon: BarChart3, title: "Delivery Performance KPIs", desc: "Track on-time delivery rates, average transit metrics, and lane history in your Customer Portal.", href: "/tracking" },
                  { icon: Clock, title: "24/7 AI Logistics Assistant", desc: "Instant answers on rate estimates, FTL vs. LTL sizing, US interstate coverage, and load lookups.", href: "/quote" },
                  { icon: Truck, title: "Mobile Driver POD Portal", desc: "Drivers capture digital recipient signatures, photos, and permission-gated location updates.", href: "/careers" },
                  { icon: ShieldCheck, title: "ELD & Carrier API Ready", desc: "Authenticated webhook architecture ready for Samsara, Motive, and enterprise ERP integration.", href: "/tracking" },
                ].map((feat, idx) => (
                  <MotionReveal key={feat.title} delayMs={idx * 65}>
                    <Link href={feat.href} className="enterprise-card rounded-2xl p-6 flex flex-col justify-between group h-full">
                      <div>
                        <div className="w-11 h-11 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] group-hover:bg-[#1769D2] group-hover:text-white transition-colors mb-4">
                          <feat.icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base font-bold text-[#102B50] group-hover:text-[#1769D2] transition-colors">
                          {tr(feat.title)}
                        </h3>
                        <p className="text-xs text-[#202B38]/75 mt-2 leading-relaxed">{tr(feat.desc)}</p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#1769D2]">
                        {tr("Explore module")} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </Link>
                  </MotionReveal>
                ))}
              </div>
            </FeatureGate>
          </div>
        </section>
      )}

      {siteConfig.sections.showServices && (
        <section className="py-16 sm:py-20 bg-[#F4F8FC] border-y border-[#E2ECF7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6">
            <MotionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#1769D2]">
                  <span className="w-4 h-[1.5px] bg-[#45A5FF]" />
                  <span>{tr("Comprehensive Freight Divisions")}</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-2 tracking-[-0.025em]">
                  {tr("Eight Specialized Logistics Solutions.")}
                </h2>
              </div>
              <FeatureGate controlKey="btn_view_all_services" variant="compact">
                <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1769D2] hover:text-[#102B50]">
                  {tr("View All Services")} <ArrowRight className="w-4 h-4" />
                </Link>
              </FeatureGate>
            </MotionReveal>

            <FeatureGate controlKey="btn_view_all_services" variant="card">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {services.map((svc, idx) => (
                <MotionReveal key={svc.slug} delayMs={idx * 50}>
                  <Link href={`/services/${svc.slug}`} className="enterprise-card rounded-2xl overflow-hidden flex flex-col group h-full">
                    <div className="relative h-44 overflow-hidden bg-[#EAF2FB]">
                      <img src={svc.image} alt={tr(svc.title)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <span className="absolute top-3 left-3 font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#050E1D]/75 backdrop-blur-sm text-[#7CC8FF] border border-[#45A5FF]/25">
                        DIV-0{idx + 1}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-base font-bold text-[#102B50] group-hover:text-[#1769D2] transition-colors">
                          {tr(svc.title)}
                        </h3>
                        <p className="text-xs text-[#202B38]/75 mt-2 leading-relaxed line-clamp-3">{tr(svc.tagline)}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#F0F5FB] flex items-center justify-between text-xs font-semibold text-[#1769D2]">
                        <span>{tr("View Specs & Quote")}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                </MotionReveal>
              ))}
              </div>
            </FeatureGate>
          </div>
        </section>
      )}

      {siteConfig.sections.showTrust && (
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Executive Governance Ledger (5 Cols) */}
            <MotionReveal className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#1769D2]">
                <span className="w-4 h-[1.5px] bg-[#45A5FF]" />
                <span>{tr("Trust, Compliance & Transparency")}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-2 tracking-[-0.025em]">
                {tr("Verified Governance. Zero Unverified Claims.")}
              </h2>
              <p className="text-sm text-[#202B38]/75 mt-3 leading-relaxed">
                {tr("In compliance with enterprise transparency standards, legal registrations, insurance certificates, and client endorsements below are clearly marked as placeholders awaiting your finalized corporate filings.")}
              </p>

              <div className="mt-6 enterprise-card rounded-2xl overflow-hidden divide-y divide-[#DCE8F5]">
                {[
                  { icon: ShieldCheck, title: "Company Certifications", body: "USDOT / MC Authority #, FMCSA Safety Rating, and SmartWay Carrier Certification IDs placeholder." },
                  { icon: Lock, title: "Cargo & Liability Insurance", body: "Primary Auto Liability & Motor Truck Cargo policy certificate slot." },
                  { icon: Building2, title: "Safety & Fleet Standards", body: "FMCSA HOS ELD compliance and preventive inspection schedules." },
                ].map((row) => (
                  <div key={row.title} className="p-4 flex items-start gap-3.5">
                    <row.icon className="w-4 h-4 text-[#1769D2] shrink-0 mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#102B50]">{tr(row.title)}</h3>
                        <span className="font-mono px-2 py-0.5 rounded text-[10px] font-bold bg-[#F4F8FC] text-[#1769D2] border border-[#DCE8F5] shrink-0">
                          {tr("Placeholder Slot")}
                        </span>
                      </div>
                      <p className="text-xs text-[#202B38]/75 mt-1 leading-relaxed">{row.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </MotionReveal>

            {/* Right Unified Accordion Ledger (7 Cols) */}
            {siteConfig.sections.showFaq && (
              <MotionReveal delayMs={90} className="lg:col-span-7">
                <h3 className="text-xl font-bold text-[#102B50] mb-4">{tr("Frequently Asked Questions")}</h3>
                <div className="enterprise-card rounded-2xl overflow-hidden divide-y divide-[#DCE8F5]">
                  {faqs.map((item, idx) => (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-[#102B50]"
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-xs text-[#1769D2]">0{idx + 1}</span>
                          <span>{item.q}</span>
                        </span>
                        <ChevronDown className={`w-4 h-4 text-[#1769D2] shrink-0 transition-transform duration-300 ${openFaq === idx ? "rotate-180" : ""}`} />
                      </button>
                      {openFaq === idx && (
                        <div className="px-6 pb-5 pl-12 text-xs sm:text-sm text-[#202B38]/80 leading-relaxed animate-fade-up">
                          {item.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </MotionReveal>
            )}
          </div>
        </section>
      )}

      {siteConfig.sections.showCtaBanner && (
        <section className="py-16 bg-[#F4F8FC] border-t border-[#E2ECF7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102B50] tracking-tight">
                {tr("Ready to Move Freight with Enterprise Precision?")}
              </h2>
              <p className="text-sm text-[#202B38]/75 mt-2">
                {tr("Calculate rates across Standard, Express, and Priority tiers, export a branded PDF quotation, or speak with our 24/7 dispatch desk.")}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <FeatureGate controlKey="nav_quote" variant="compact">
                <Link href="/quote" className="px-6 py-3.5 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-sm font-bold shadow-md transition-colors">
                  {tr("Launch Quote Calculator")}
                </Link>
              </FeatureGate>
              <FeatureGate controlKey="btn_contact_dispatch" variant="compact">
                <Link href="/contact" className="px-6 py-3.5 rounded-xl bg-white border border-[#CBDDF2] text-[#102B50] text-sm font-bold hover:bg-[#EAF2FB] transition-colors">
                  {tr("Contact Dispatch")}
                </Link>
              </FeatureGate>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
