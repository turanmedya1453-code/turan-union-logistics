"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Truck,
  DollarSign,
  Clock,
  ArrowLeft,
  Navigation,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { FeatureGate } from "@/components/FeatureControlProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export default function DriverCareerPortal() {
  const { tr, lang } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const careerTruckImage =
    siteConfig.brandAssets?.fleetDryVanImage || siteConfig.hero.heroImage || "/images/hero-semi-truck.jpg";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cdlClass, setCdlClass] = useState<"CDL-A" | "CDL-B" | "Owner-Operator">("CDL-A");
  const [yearsExperience, setYearsExperience] = useState(2);
  const [homeState, setHomeState] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    try {
      const idemKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const sourcePage = typeof window !== "undefined" ? window.location.pathname : "/careers/driver";
      const res = await fetch("/api/careers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          cdlClass,
          yearsExperience: Number(yearsExperience),
          homeState,
          message,
          sourcePage,
          website_url: honeypot,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Application failed.");
        return;
      }
      setStatus("success");
      setFullName("");
      setEmail("");
      setPhone("");
      setHomeState("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMsg("Network error submitting application.");
    }
  }

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1769D2] hover:text-[#102B50] mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {tr("Home")}
            </Link>
            <div className="block text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
              {tr("Driver Careers")} · {tr("APPLY AS A DRIVER")}
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2 leading-[1.1]">
              {tr("Drive Late-Model Equipment with Respect & Precision.")}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#202B38]/75 leading-relaxed">
              {lang === "tr"
                ? "Turan Union bünyesinde yeni model çekiciler, haftalık düzenli ödemeler ve 7/24 profesyonel dispeç desteğiyle uzun yol veya bölgesel hatlarda kariyer yapın."
                : lang === "ru"
                  ? "Работайте в Turan Union на современных тягачах со стабильными еженедельными выплатами и круглосуточной поддержкой диспетчеров."
                  : "Join Turan Union Fleet with late-model Class-8 tractors, weekly settlements, predictable home time, and 24/7 dispatch support."}
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  icon: DollarSign,
                  title:
                    lang === "tr"
                      ? "Şeffaf Haftalık Ödeme"
                      : lang === "ru"
                        ? "Прозрачные выплаты"
                        : "Transparent Settlements",
                },
                {
                  icon: Truck,
                  title:
                    lang === "tr" ? "2024–2026 Çekici Filosu" : lang === "ru" ? "Тягачи 2024–2026" : "2024–2026 Tractors",
                },
                {
                  icon: Clock,
                  title:
                    lang === "tr" ? "Planlı Ev İzni" : lang === "ru" ? "Стабильный график" : "Predictable Home Time",
                },
              ].map((b) => (
                <div key={b.title} className="bg-white border border-[#E2ECF7] rounded-xl p-3.5 shadow-2xs">
                  <b.icon className="w-4 h-4 text-[#1769D2] mb-1.5" />
                  <div className="text-xs font-bold text-[#102B50]">{b.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-xl">
              <img src={careerTruckImage} alt="Modern Class-8 semi-truck on highway" className="w-full h-80 object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 max-w-4xl mx-auto px-6">
        <div className="enterprise-card rounded-3xl p-6 sm:p-10">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1769D2] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> CDL-A / CDL-B / Owner-Operator
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              <Navigation className="w-3 h-3" />
              {lang === "tr" ? "Doğrudan Dispeç & İK Kaydı" : lang === "ru" ? "Прямая отправка в отдел кадров" : "Direct Dispatch HR Queue"}
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-[#102B50] mb-6">{tr("Apply to Drive with Turan Union")}</h2>

          {status === "success" ? (
            <div className="p-6 rounded-2xl bg-[#F4F8FC] border border-[#1769D2]/30 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#1769D2] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#102B50]">
                    {lang === "tr"
                      ? "Sürücü Başvurunuz Alındı ve Yönetici Paneline İletildi"
                      : lang === "ru"
                        ? "Заявка водителя принята и отправлена администратору"
                        : "Driver Application Received & Logged to Operations"}
                  </div>
                  <p className="text-xs text-[#202B38]/75 mt-1">
                    {lang === "tr"
                      ? "Filo insan kaynakları ekibimiz en kısa sürede telefon veya e-posta üzerinden sizinle iletişime geçecektir."
                      : lang === "ru"
                        ? "Наш отдел кадров свяжется с вами в ближайшее время по телефону или e-mail."
                        : "Our Fleet Recruitment Desk will review your CDL credentials and contact you shortly."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="text-xs font-bold text-[#1769D2] hover:underline"
              >
                {lang === "tr" ? "Yeni Başvuru Oluştur" : lang === "ru" ? "Отправить ещё заявку" : "Submit Another Application"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" aria-hidden="true" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                    {lang === "tr" ? "Ad Soyad *" : lang === "ru" ? "ФИО *" : "Full Name *"}
                  </label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === "tr" ? "Adınız Soyadınız" : "Full Name"}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                    {lang === "tr" ? "Telefon *" : lang === "ru" ? "Телефон *" : "Phone *"}
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (571) 622-6216"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                    {lang === "tr" ? "Ehliyet Sınıfı" : lang === "ru" ? "Категория CDL" : "License Class"}
                  </label>
                  <select
                    value={cdlClass}
                    onChange={(e) => setCdlClass(e.target.value as typeof cdlClass)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] bg-white focus:outline-none focus:border-[#1769D2]"
                  >
                    <option value="CDL-A">CDL-A</option>
                    <option value="CDL-B">CDL-B</option>
                    <option value="Owner-Operator">Owner-Operator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                    {lang === "tr" ? "Deneyim (Yıl) *" : lang === "ru" ? "Стаж (лет) *" : "Years Experience *"}
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={50}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                  {lang === "tr" ? "Şehir / Bölge *" : lang === "ru" ? "Город / Штат *" : "Home State / City *"}
                </label>
                <input
                  required
                  type="text"
                  value={homeState}
                  onChange={(e) => setHomeState(e.target.value)}
                  placeholder={lang === "tr" ? "Örn: Chicago, IL" : "Chicago, IL"}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
                  {lang === "tr" ? "Ekipman Tecrübesi ve Notlar" : lang === "ru" ? "Опыт на технике и примечания" : "Equipment Experience & Notes"}
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    lang === "tr"
                      ? "Dry Van, Reefer, Flatbed deneyimi, tercih edilen hatlar ve başlangıç tarihi..."
                      : lang === "ru"
                        ? "Опыт с Dry Van, Reefer, Flatbed, предпочитаемые маршруты..."
                        : "Dry Van, Reefer, Flatbed experience, preferred lanes, and availability..."
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4E4F7] focus:outline-none focus:border-[#1769D2]"
                />
              </div>

              {status === "error" && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {errorMsg}
                </div>
              )}

              <FeatureGate controlKey="btn_career_apply">
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="btn-shimmer inline-flex items-center gap-2 px-7 py-3.5 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-md disabled:opacity-60"
                >
                  <Truck className="w-4 h-4" />
                  {status === "submitting" ? "..." : tr("Submit Driver Application")}
                </button>
              </FeatureGate>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
