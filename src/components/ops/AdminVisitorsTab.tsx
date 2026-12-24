"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Radio,
  Globe2,
  MousePointerClick,
  Monitor,
  Clock,
  Filter,
  FileSpreadsheet,
  FileDown,
  ShieldBan,
  ShieldAlert,
  Users,
  ArrowRight,
  Activity,
  X,
  Info,
  TrendingUp,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface TrafficBucket {
  period: string;
  unique_visitors: number;
  sessions: number;
  page_views: number;
  clicks: number;
}

interface AnalyticsSnapshot {
  serverNow: string;
  summary: {
    activeVisitorsCount: number;
    activeSessionsCount: number;
    totalUniqueVisitors: number;
    totalSessions: number;
    formStarts: number;
    formSubmits: number;
    conversionRatePct: number;
  };
  activeVisitors: Array<Record<string, unknown>>;
  visitorSessions: Array<Record<string, unknown>>;
  uniqueVisitorsList: Array<Record<string, unknown>>;
  visitorEvents: Array<Record<string, unknown>>;
  topPages: Array<{ path: string; title?: string; views: number; unique_visitors: number; avg_duration: number | null }>;
  topButtons: Array<{ element_label: string; path: string; clicks: number }>;
  serviceInterest: Array<{ path: string; hits: number; unique_visitors: number }>;
  navigationFlows: Array<{ from_path: string; to_path: string; transitions: number }>;
  trafficSources: Array<{ source: string; unique_visitors: number; sessions: number }>;
  dailyTraffic: TrafficBucket[];
  weeklyTraffic: TrafficBucket[];
  monthlyTraffic: TrafficBucket[];
  deviceDistribution?: Array<{ deviceType: string; count: number; pct: number }>;
  countryDistribution?: Array<{ country: string; count: number }>;
  cityDistribution?: Array<{ city: string; country: string; count: number }>;
  browserDistribution?: Array<{ browser: string; count: number }>;
  osDistribution?: Array<{ os: string; count: number }>;
}

const COUNTRY_TR: Record<string, string> = {
  Uzbekistan: "Özbekistan",
  Turkey: "Türkiye",
  "United States": "Amerika Birleşik Devletleri",
  China: "Çin",
  Germany: "Almanya",
  Canada: "Kanada",
  France: "Fransa",
  Russia: "Rusya",
  Kazakhstan: "Kazakistan",
  "United Kingdom": "Birleşik Krallık",
  Netherlands: "Hollanda",
  Kyrgyzstan: "Kırgızistan",
  Tajikistan: "Tacikistan",
  Turkmenistan: "Türkmenistan",
  Azerbaijan: "Azerbaycan",
};

const COUNTRY_RU: Record<string, string> = {
  Uzbekistan: "Узбекистан",
  Turkey: "Турция",
  "United States": "США",
  China: "Китай",
  Germany: "Германия",
  Canada: "Канада",
  France: "Франция",
  Russia: "Россия",
  Kazakhstan: "Казахстан",
  "United Kingdom": "Великобритания",
  Netherlands: "Нидерланды",
};

function localizeCountry(name: string, lang: string): string {
  if (!name) return name;
  if (lang === "tr") return COUNTRY_TR[name] || name;
  if (lang === "ru") return COUNTRY_RU[name] || name;
  return name;
}

interface AdminVisitorsTabProps {
  adminToken: string;
  role: "admin" | "dispatcher";
  postAction: (payload: Record<string, unknown>, msg: string) => Promise<unknown>;
}

function formatDuration(sec: number, lang = "en"): string {
  const s = Math.max(0, Math.round(sec));
  const unitSec = lang === "tr" ? "sn" : lang === "ru" ? "сек" : "s";
  const unitMin = lang === "tr" ? "dk" : lang === "ru" ? "м" : "m";
  if (s < 60) return `${s} ${unitSec}`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}${unitMin} ${rem}${unitSec}`;
}

function formatLocalTime(iso: unknown): string {
  if (!iso) return "—";
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
}

export default function AdminVisitorsTab({ adminToken, role, postAction }: AdminVisitorsTabProps) {
  const { lang } = useLanguage();
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [chartMode, setChartMode] = useState<"daily" | "weekly" | "monthly">("daily");

  const [country, setCountry] = useState("");
  const [page, setPage] = useState("");
  const [device, setDevice] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedSession, setSelectedSession] = useState<Record<string, unknown> | null>(null);
  const [sessionTimeline, setSessionTimeline] = useState<Array<Record<string, unknown>>>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>({});

  const t = (en: string, trText: string, ruText: string) =>
    lang === "tr" ? trText : lang === "ru" ? ruText : en;

  const fetchSnapshot = useCallback(async () => {
    if (role !== "admin") return;
    const sp = new URLSearchParams();
    if (country.trim()) sp.set("country", country.trim());
    if (page.trim()) sp.set("page", page.trim());
    if (device.trim()) sp.set("device", device.trim());
    if (activeOnly) sp.set("activeOnly", "1");
    if (dateFrom.trim()) sp.set("dateFrom", dateFrom.trim());
    if (dateTo.trim()) sp.set("dateTo", dateTo.trim());

    try {
      const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/analytics?${sp.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as AnalyticsSnapshot;
        setSnapshot(json);
      }
    } catch {
      // retry on next tick
    }
  }, [adminToken, role, country, page, device, activeOnly, dateFrom, dateTo]);

  useEffect(() => {
    if (role !== "admin") return;
    fetchSnapshot();
  }, [fetchSnapshot, role]);

  // Real-time SSE connection + fallback expiry sync
  useEffect(() => {
    if (role !== "admin" || !liveEnabled) {
      setSseConnected(false);
      return;
    }

    let es: EventSource | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    if (typeof EventSource !== "undefined") {
      es = new EventSource(`/api/ops/${encodeURIComponent(adminToken)}/analytics/stream`);
      es.addEventListener("connected", () => setSseConnected(true));
      es.addEventListener("analytics_update", () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          fetchSnapshot();
        }, 120);
      });
      es.onerror = () => {
        setSseConnected(false);
      };
    }

    // Periodic check every 8s to reflect automatic 45s timeout expiration of disconnected tabs
    const expiryPoll = setInterval(() => {
      if (document.visibilityState === "visible") fetchSnapshot();
    }, 8000);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      clearInterval(expiryPoll);
      if (es) es.close();
      setSseConnected(false);
    };
  }, [adminToken, role, liveEnabled, fetchSnapshot]);

  async function openSessionInspector(sess: Record<string, unknown>) {
    setSelectedSession(sess);
    setTimelineLoading(true);
    try {
      const res = await fetch(
        `/api/ops/${encodeURIComponent(adminToken)}/analytics?sessionId=${encodeURIComponent(String(sess.session_id))}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { events?: Array<Record<string, unknown>> };
        setSessionTimeline(json.events || []);
      }
    } finally {
      setTimelineLoading(false);
    }
  }

  if (role !== "admin") {
    return (
      <div className="enterprise-card rounded-3xl p-10 text-center space-y-3 bg-white">
        <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-extrabold text-[#102B50]">
          {t("Super Admin Access Required", "Sadece Yetkili Super Admin Erişebilir", "Требуются права Super Admin")}
        </h3>
        <p className="text-xs text-[#202B38]/70 max-w-md mx-auto">
          {t(
            "Visitor IPs, geolocation, and behavioral analytics are restricted exclusively to authenticated Super Admin accounts.",
            "Ziyaretçi IP adresleri, konum ve davranış analitiği verilerine yalnızca yetkili Super Admin erişebilir.",
            "Данные аналитики и IP-адреса доступны только Super Admin."
          )}
        </p>
      </div>
    );
  }

  const exportUrl = (dataset: string, format: string) => {
    const sp = new URLSearchParams({ dataset, format, lang });
    if (country.trim()) sp.set("country", country.trim());
    if (page.trim()) sp.set("page", page.trim());
    if (device.trim()) sp.set("device", device.trim());
    if (activeOnly) sp.set("activeOnly", "1");
    if (dateFrom.trim()) sp.set("dateFrom", dateFrom.trim());
    if (dateTo.trim()) sp.set("dateTo", dateTo.trim());
    return `/api/ops/${encodeURIComponent(adminToken)}/export?${sp.toString()}`;
  };

  const summary = snapshot?.summary || {
    activeVisitorsCount: 0,
    activeSessionsCount: 0,
    totalUniqueVisitors: 0,
    totalSessions: 0,
    formStarts: 0,
    formSubmits: 0,
    conversionRatePct: 0,
  };
  const sessions = snapshot?.visitorSessions || [];
  const events = snapshot?.visitorEvents || [];
  const topPages = snapshot?.topPages || [];
  const topButtons = snapshot?.topButtons || [];
  const serviceInterest = snapshot?.serviceInterest || [];
  const navigationFlows = snapshot?.navigationFlows || [];
  const trafficSources = snapshot?.trafficSources || [];
  const rawDeviceDist = snapshot?.deviceDistribution || [];
  const countryDistribution = snapshot?.countryDistribution || [];
  const cityDistribution = snapshot?.cityDistribution || [];
  const browserDistribution = snapshot?.browserDistribution || [];
  const osDistribution = snapshot?.osDistribution || [];

  const totalDevices = Math.max(
    1,
    rawDeviceDist.reduce((acc, item) => acc + Number(item.count || 0), 0)
  );
  const canonicalDevices = (["Desktop", "Mobile", "Tablet"] as const).map((dtype) => {
    const found = rawDeviceDist.find((d) => d.deviceType === dtype);
    const cnt = Number(found?.count || 0);
    const pct = found ? Number(found.pct || 0) : Math.round((cnt / totalDevices) * 100);
    return { deviceType: dtype, count: cnt, pct };
  });

  const activeSeries: TrafficBucket[] =
    chartMode === "weekly"
      ? snapshot?.weeklyTraffic || []
      : chartMode === "monthly"
        ? snapshot?.monthlyTraffic || []
        : snapshot?.dailyTraffic || [];
  const maxDualVal = Math.max(
    1,
    ...activeSeries.map((d) => Math.max(Number(d.sessions || 0), Number(d.page_views || 0)))
  );

  return (
    <div className="space-y-6">
      {/* 1. REAL-TIME LIVE PULSE HEADER + SSE STATUS + EXPORTS */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-emerald-200">
        <div className="flex items-center gap-4">
          <div className="relative w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Radio className="w-6 h-6" />
            {liveEnabled && (
              <>
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-600" />
              </>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {t("Real-Time Active Visitors (Deduplicated)", "Şu Anda Aktif Ziyaretçi (Tekil)", "Активных посетителей сейчас")}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  sseConnected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {sseConnected ? "SSE LIVE STREAM" : liveEnabled ? "LIVE SYNCING" : "PAUSED"}
              </span>
            </div>
            <div className="text-3xl font-extrabold text-[#102B50] mt-0.5">{summary.activeVisitorsCount}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#102B50] cursor-pointer">
            <input type="checkbox" checked={liveEnabled} onChange={(e) => setLiveEnabled(e.target.checked)} className="accent-[#1769D2]" />
            {t("Real-Time Auto-Update", "Canlı Otomatik Güncelleme", "Live автообновление")}
          </label>
          <a href={exportUrl("visitors", "xlsx")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Visitors .xlsx
          </a>
          <a href={exportUrl("visitors", "pdf")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
            <FileDown className="w-3.5 h-3.5 text-[#1769D2]" /> Visitors .pdf
          </a>
          <a href={exportUrl("analytics", "xlsx")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Analytics .xlsx
          </a>
          <a href={exportUrl("analytics", "pdf")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">
            <FileDown className="w-3.5 h-3.5 text-[#1769D2]" /> Analytics .pdf
          </a>
        </div>
      </div>

      {/* TECHNICAL PRIVACY & ACCURACY NOTICE (NO MAC ADDRESS / VPN CAVEAT) */}
      <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-start gap-3 text-xs text-[#202B38]/80">
        <Info className="w-4 h-4 text-[#1769D2] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#102B50]">
            {t("Telemetry & Privacy Standards:", "Telemetri ve Gizlilik Bilgilendirmesi:", "Стандарты телеметрии и приватности:")}
          </strong>{" "}
          {t(
            "All metrics come strictly from verified database events (crawlers/bots filtered). Note: Hardware MAC addresses cannot be read by web browsers over the internet, and IP geolocation reflects approximate network routing (VPNs, proxies, or mobile carrier CGNAT gateways may shift reported cities).",
            "Tüm veriler bot trafiği filtrelenmiş gerçek veritabanı kayıtlarından gelir. Not: Tarayıcı güvenlik standartları gereği internet üzerinden cihaz MAC adresi alınamaz; IP tabanlı konum ise yaklaşık ağ konumunu gösterir ve VPN, proxy veya mobil operatör ağlarında gerçek fiziksel konumdan farklı görünebilir.",
            "Все показатели основаны на реальных событиях БД (боты отфильтрованы). Браузеры не передают MAC-адрес устройства, а геолокация по IP показывает приблизительное расположение узла сети (VPN/прокси или мобильный оператор могут смещать город)."
          )}
        </p>
      </div>

      {/* 2. KPI SUMMARY ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-emerald-700 flex items-center justify-between">
            <span>{t("Active Sessions Now", "Aktif Oturum", "Активных сессий")}</span>
            <Activity className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{summary.activeSessionsCount}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-[#1769D2] flex items-center justify-between">
            <span>{t("Unique Visitors (Deduplicated)", "Tekil Ziyaretçi", "Уникальных посетителей")}</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">
            {summary.totalUniqueVisitors} <span className="text-xs font-semibold text-[#202B38]/60">/ {summary.totalSessions} sess</span>
          </div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-[#1769D2] flex items-center justify-between">
            <span>{t("Form Funnel (Start → Submit)", "Form Dönüşüm Hunisi", "Конверсия форм")}</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">
            {summary.conversionRatePct}%{" "}
            <span className="text-xs font-semibold text-[#202B38]/60">
              ({summary.formStarts} → {summary.formSubmits})
            </span>
          </div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-[#1769D2] flex items-center justify-between">
            <span>{t("Tracked Events", "Kaydedilen Hareket", "Всего событий")}</span>
            <MousePointerClick className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{events.length}+</div>
        </div>
      </div>

      {/* 3. FILTER TOOLBAR */}
      <div className="enterprise-card rounded-2xl p-4 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-end gap-3 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#102B50] py-1">
          <Filter className="w-4 h-4 text-[#1769D2]" />
          {t("Filters:", "Filtrele:", "Фильтры:")}
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#202B38]/65 mb-1">Country / City</label>
          <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Uzbekistan, Turkey, USA..." className="px-3 py-2 rounded-lg border border-[#D4E4F7] w-full sm:w-40" />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#202B38]/65 mb-1">Page Path</label>
          <input value={page} onChange={(e) => setPage(e.target.value)} placeholder="/quote, /trucks-for-sale" className="px-3 py-2 rounded-lg border border-[#D4E4F7] w-full sm:w-40" />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#202B38]/65 mb-1">Device</label>
          <select value={device} onChange={(e) => setDevice(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D4E4F7] bg-white w-full sm:w-32">
            <option value="">All Devices</option>
            <option value="Desktop">Desktop</option>
            <option value="Mobile">Mobile</option>
            <option value="Tablet">Tablet</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#202B38]/65 mb-1">From</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D4E4F7] w-full sm:w-auto" />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#202B38]/65 mb-1">To</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-lg border border-[#D4E4F7] w-full sm:w-auto" />
        </div>
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F4F8FC] border border-[#D4E4F7] font-bold text-[#102B50] cursor-pointer">
          <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} className="accent-emerald-600" />
          {t("Active Online Only", "Sadece Canlı Aktifler", "Только онлайн")}
        </label>
        <button type="button" onClick={fetchSnapshot} className="px-4 py-2 rounded-xl bg-[#1769D2] text-white font-bold w-full sm:w-auto">
          {t("Apply", "Uygula", "Применить")}
        </button>
      </div>

      {/* 4A. ZİYARET VE SAYFA GÖRÜNTÜLEME GRAFİĞİ + CİHAZ TÜRÜ DAĞILIMI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 enterprise-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg font-extrabold text-[#102B50]">
              {t("Visit & Page View Chart", "Ziyaret ve Sayfa Görüntüleme Grafiği", "График визитов и просмотров")}
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-3 text-xs font-semibold text-[#202B38]/85">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                  {t("Visits", "Ziyaret", "Визиты")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block" />
                  {t("Page Views", "Görüntüleme", "Просмотры")}
                </span>
              </div>
              <div className="inline-flex rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] p-1 gap-1 text-[11px]">
                {(["daily", "weekly", "monthly"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChartMode(m)}
                    className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-colors ${
                      chartMode === m ? "bg-[#1769D2] text-white" : "text-[#102B50] hover:bg-[#EAF3FD]"
                    }`}
                  >
                    {m === "daily" ? t("Daily", "Günlük", "День") : m === "weekly" ? t("Weekly", "Haftalık", "Неделя") : t("Monthly", "Aylık", "Месяц")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeSeries.length === 0 ? (
            <p className="text-xs text-[#202B38]/60 py-14 text-center">
              {t("No verified traffic periods recorded yet.", "Henüz doğrulanmış trafik kaydı bulunmuyor.", "Данных о трафике пока нет.")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <div className="flex items-end justify-around gap-3 h-56 pt-6 pb-1 border-b border-[#DCE8F5] min-w-[320px]">
                {activeSeries.map((d) => {
                  const sessionsCount = Number(d.sessions || 0);
                  const viewsCount = Number(d.page_views || 0);
                  const visitsH = sessionsCount > 0 ? Math.max(8, Math.round((sessionsCount / maxDualVal) * 100)) : 2;
                  const viewsH = viewsCount > 0 ? Math.max(8, Math.round((viewsCount / maxDualVal) * 100)) : 2;
                  const shortLabel = d.period.length === 10 ? d.period.slice(5) : d.period;
                  return (
                    <div key={d.period} className="flex-1 flex flex-col items-center gap-2 min-w-[44px] h-full justify-end group">
                      <div className="flex items-end justify-center gap-1.5 w-full h-full">
                        <div className="flex flex-col items-center justify-end h-full">
                          <span className="text-[10px] font-bold text-amber-600 mb-1 opacity-85 group-hover:opacity-100">
                            {sessionsCount}
                          </span>
                          <div
                            className="w-3.5 sm:w-4.5 rounded-t-md bg-amber-500 transition-all duration-500 shadow-xs"
                            style={{ height: `${visitsH}%` }}
                            title={`${d.period} — ${t("Visits", "Ziyaret", "Визиты")}: ${sessionsCount}`}
                          />
                        </div>
                        <div className="flex flex-col items-center justify-end h-full">
                          <span className="text-[10px] font-bold text-sky-600 mb-1 opacity-85 group-hover:opacity-100">
                            {viewsCount}
                          </span>
                          <div
                            className="w-3.5 sm:w-4.5 rounded-t-md bg-sky-500 transition-all duration-500 shadow-xs"
                            style={{ height: `${viewsH}%` }}
                            title={`${d.period} — ${t("Views", "Görüntüleme", "Просмотры")}: ${viewsCount}`}
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-[#202B38]/75 font-mono truncate max-w-full">{shortLabel}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Cihaz Türü Dağılımı */}
        <div className="lg:col-span-5 enterprise-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h3 className="text-base sm:text-lg font-extrabold text-[#102B50]">
              {t("Device Type Distribution", "Cihaz Türü Dağılımı", "Типы устройств")}
            </h3>
            <div className="space-y-4">
              {canonicalDevices.map((dev) => {
                const Icon = dev.deviceType === "Mobile" ? Smartphone : dev.deviceType === "Tablet" ? Tablet : Monitor;
                const label =
                  dev.deviceType === "Mobile"
                    ? t("Mobile", "Telefon", "Телефон")
                    : dev.deviceType === "Tablet"
                      ? t("Tablet", "Tablet", "Планшет")
                      : t("Desktop", "Bilgisayar", "Компьютер");
                const iconColor =
                  dev.deviceType === "Mobile"
                    ? "text-sky-600"
                    : dev.deviceType === "Tablet"
                      ? "text-amber-600"
                      : "text-emerald-600";
                const barColor =
                  dev.deviceType === "Mobile"
                    ? "bg-amber-500"
                    : dev.deviceType === "Tablet"
                      ? "bg-amber-500"
                      : "bg-amber-500";
                return (
                  <div key={dev.deviceType} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="inline-flex items-center gap-2 font-bold text-[#102B50]">
                        <Icon className={`w-4 h-4 ${iconColor}`} />
                        {label}
                      </span>
                      <span className="font-mono font-bold text-[#102B50]">
                        {dev.count} <span className="text-[#202B38]/60 font-semibold">({dev.pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EAF2FB] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${dev.count > 0 ? Math.max(2, dev.pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2ECF7] flex items-center justify-between text-[11px] text-[#202B38]/65">
            <span>{t("Verified Browser & Device Telemetry", "Doğrulanmış Cihaz Telemetrisi", "Телеметрия устройств")}</span>
            <span className="font-mono font-bold text-[#1769D2]">
              {rawDeviceDist.reduce((a, b) => a + Number(b.count || 0), 0)} {t("sessions", "oturum", "сессий")}
            </span>
          </div>
        </div>
      </div>

      {/* 4B. EN ÇOK GÖRÜNTÜLENEN SAYFALAR | ÜLKE VE ŞEHİR DAĞILIMI | TARAYICI VE İŞLETİM SİSTEMİ DAĞILIMI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: En Çok Görüntülenen Sayfalar ve Makaleler */}
        <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-extrabold text-[#102B50]">
            {t("Most Viewed Pages & Articles", "En Çok Görüntülenen Sayfalar ve Makaleler", "Популярные страницы и статьи")}
          </h3>
          <div className="divide-y divide-[#E2ECF7] max-h-80 overflow-y-auto pr-1">
            {topPages.length === 0 ? (
              <p className="text-xs text-[#202B38]/60 py-4">{t("No page views recorded yet.", "Henüz sayfa görüntülemesi yok.", "Нет данных.")}</p>
            ) : (
              topPages.slice(0, 10).map((p) => (
                <div key={p.path} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#102B50] truncate">{p.path}</span>
                    <span className="font-mono font-extrabold text-amber-600 shrink-0">{p.views}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#202B38]/65">
                    <span className="truncate">{p.title || "Turan Union Logistics"}</span>
                    <span className="font-mono shrink-0">{formatDuration(Number(p.avg_duration || 0), lang)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Ülke ve Şehir Dağılımı */}
        <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-extrabold text-[#102B50]">
            {t("Country & City Distribution", "Ülke ve Şehir Dağılımı", "Страны и города")}
          </h3>
          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#202B38]/55">
                {t("COUNTRIES", "ÜLKELER", "СТРАНЫ")}
              </div>
              {countryDistribution.length === 0 ? (
                <p className="text-xs text-[#202B38]/60">—</p>
              ) : (
                countryDistribution.slice(0, 8).map((c) => (
                  <div key={c.country} className="flex items-center justify-between gap-2 text-xs py-0.5">
                    <span className="font-semibold text-[#102B50] truncate">{localizeCountry(c.country, lang)}</span>
                    <span className="font-mono font-extrabold text-amber-600 shrink-0">{c.count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[#E2ECF7] pt-3 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#202B38]/55">
                {t("CITIES", "ŞEHİRLER", "ГОРОДА")}
              </div>
              {cityDistribution.length === 0 ? (
                <p className="text-xs text-[#202B38]/60">—</p>
              ) : (
                cityDistribution.slice(0, 8).map((ci, idx) => (
                  <div key={`${ci.city}-${ci.country}-${idx}`} className="flex items-center justify-between gap-2 text-xs py-0.5">
                    <span className="font-semibold text-[#102B50] truncate">
                      {ci.city}, {localizeCountry(ci.country, lang)}
                    </span>
                    <span className="font-mono font-extrabold text-[#102B50] shrink-0">{ci.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Column 3: Tarayıcı ve İşletim Sistemi Dağılımı */}
        <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-extrabold text-[#102B50]">
            {t("Browser & OS Distribution", "Tarayıcı ve İşletim Sistemi Dağılımı", "Браузеры и ОС")}
          </h3>
          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#202B38]/55">
                {t("BROWSERS", "TARAYICILAR", "БРАУЗЕРЫ")}
              </div>
              {browserDistribution.length === 0 ? (
                <p className="text-xs text-[#202B38]/60">—</p>
              ) : (
                browserDistribution.slice(0, 8).map((b) => (
                  <div key={b.browser} className="flex items-center justify-between gap-2 text-xs py-0.5">
                    <span className="font-semibold text-[#102B50] truncate">{b.browser}</span>
                    <span className="font-mono font-extrabold text-sky-600 shrink-0">{b.count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[#E2ECF7] pt-3 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#202B38]/55">
                {t("OPERATING SYSTEMS", "İŞLETİM SİSTEMLERİ", "ОПЕРАЦИОННЫЕ СИСТЕМЫ")}
              </div>
              {osDistribution.length === 0 ? (
                <p className="text-xs text-[#202B38]/60">—</p>
              ) : (
                osDistribution.slice(0, 8).map((o) => (
                  <div key={o.os} className="flex items-center justify-between gap-2 text-xs py-0.5">
                    <span className="font-semibold text-[#102B50] truncate">{o.os}</span>
                    <span className="font-mono font-extrabold text-[#102B50] shrink-0">{o.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. LIVE STREAM TICKER, MOST CLICKED BUTTONS & NAVIGATION FLOWS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="enterprise-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" />
            {t("Live Entries, Clicks & Exits Feed", "Anlık Giriş, Tıklama ve Çıkış Akışı", "Лента событий в реальном времени")}
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto text-xs pr-1">
            {events.length === 0 ? (
              <p className="text-[#202B38]/60">No events recorded yet.</p>
            ) : (
              events.slice(0, 30).map((ev) => (
                <div key={String(ev.id)} className="p-2.5 rounded-xl bg-[#F4F8FC] border border-[#E2ECF7] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                          ev.event_type === "session_start"
                            ? "bg-emerald-100 text-emerald-800"
                            : ev.event_type === "session_end"
                              ? "bg-red-100 text-red-700"
                              : ev.event_type === "form_submit"
                                ? "bg-indigo-100 text-indigo-800"
                                : "bg-[#EAF3FD] text-[#1769D2]"
                        }`}
                      >
                        {String(ev.event_type)}
                      </span>
                      <span className="font-mono font-bold text-[#102B50] truncate">{String(ev.path)}</span>
                    </div>
                    <div className="text-[11px] text-[#202B38]/75 truncate mt-0.5">
                      {ev.element_label ? String(ev.element_label) : ev.from_path ? `${String(ev.from_path)} → ${String(ev.path)}` : `${localizeCountry(String(ev.country || ""), lang)} (${String(ev.ip_address)})`}
                    </div>
                  </div>
                  <span className="text-[10px] text-[#202B38]/55 shrink-0 font-mono">
                    {new Date(String(ev.created_at)).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="enterprise-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2">
            <MousePointerClick className="w-4 h-4 text-[#1769D2]" /> {t("Most Clicked Buttons", "En Çok Tıklanan Butonlar", "Популярные кнопки")}
          </h3>
          <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
            {topButtons.map((b, i) => (
              <div key={i} className="flex items-center justify-between gap-2 py-1.5 border-b border-[#F0F5FB]">
                <div className="min-w-0">
                  <div className="font-semibold text-[#102B50] truncate">{b.element_label}</div>
                  <div className="text-[10px] font-mono text-[#202B38]/60 truncate">{b.path}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#F4F8FC] text-[#1769D2] font-bold shrink-0">{b.clicks}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="enterprise-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102B50] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#1769D2]" /> {t("Service Interest & Flows", "Hizmet İlgisi & Sayfa Geçişleri", "Интерес к услугам")}
          </h3>
          <div className="space-y-2 text-xs max-h-56 overflow-y-auto">
            {serviceInterest.map((s) => (
              <div key={s.path} className="flex items-center justify-between gap-2 py-1 border-b border-[#F0F5FB]">
                <span className="font-mono font-semibold text-[#102B50] truncate">{s.path}</span>
                <span className="text-[#1769D2] font-bold shrink-0">{s.hits} hits</span>
              </div>
            ))}
            {navigationFlows.slice(0, 6).map((f, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 py-1 text-[11px] text-[#202B38]/75">
                <span className="inline-flex items-center gap-1 truncate font-mono">
                  {f.from_path} <ArrowRight className="w-3 h-3 text-[#1769D2]" /> {f.to_path}
                </span>
                <span className="font-bold text-[#102B50] shrink-0">{f.transitions}×</span>
              </div>
            ))}
            {trafficSources.slice(0, 4).map((ts, idx) => (
              <div key={`src-${idx}`} className="flex items-center justify-between gap-2 py-1 text-[11px] bg-[#F4F8FC] px-2 rounded">
                <span className="truncate font-semibold text-[#102B50]">Source: {ts.source}</span>
                <span className="font-bold text-[#1769D2] shrink-0">{ts.sessions} sess</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. ZİYARETÇİ KAYITLARI (CLEAN 7-COLUMN ENTERPRISE LOGS + EXPANDABLE PAGES) */}
      <div className="enterprise-card rounded-2xl p-4 sm:p-6 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base font-extrabold text-[#102B50] flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-[#1769D2]" />
            {t("Visitor Logs", "Ziyaretçi Kayıtları", "Журнал посетителей")}
          </h3>
          <span className="px-3 py-1 rounded-full bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-extrabold text-[#102B50] font-mono">
            {sessions.length} / {summary.totalSessions}
          </span>
        </div>

        <table className="w-full min-w-[920px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2ECF7] text-[#202B38]/65">
              <th className="pb-3">{t("Date & Time", "Tarih ve Saat", "Дата и время")}</th>
              <th className="pb-3">{t("IP Address", "IP Adresi", "IP адрес")}</th>
              <th className="pb-3">{t("Country / Region / City", "Ülke / Bölge / Şehir", "Страна / Регион / Город")}</th>
              <th className="pb-3">{t("Pages & Articles Viewed", "Görüntülenen Sayfa ve Makaleler", "Просмотренные страницы")}</th>
              <th className="pb-3">{t("Dwell Time", "Geçirdiği Süre", "Время на сайте")}</th>
              <th className="pb-3">{t("Device / Browser / OS", "Cihaz / Tarayıcı / İS", "Устройство / Браузер / ОС")}</th>
              <th className="pb-3 text-right">{t("Visit Count", "Ziyaret Sayısı", "Визиты")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F5FB]">
            {sessions.map((v) => {
              const sid = String(v.session_id);
              const isLive = Number(v.is_live) === 1;
              const isExpanded = Boolean(expandedPages[sid]);
              const pagesViewed = Array.isArray(v.pages_viewed)
                ? (v.pages_viewed as Array<{ path: string; views: number; dwell_sec: number }>)
                : [{ path: String(v.current_path || "/"), views: 1, dwell_sec: Number(v.total_duration_sec || 0) }];
              const visitNum = Math.max(1, Number(v.visitor_total_sessions || 1));
              const isRepeat = Number(v.is_returning) === 1 || visitNum > 1;
              const countryStr = String(v.country || "Unknown");
              const rawCityStr = String(v.city || "");
              const rawRegionStr = String(v.region || "");
              const cityStr = !rawCityStr || rawCityStr === "Detected City" || rawCityStr === "Unknown" ? "—" : rawCityStr;
              const regionStr = !rawRegionStr || rawRegionStr === "Detected City" || rawRegionStr === "Unknown" ? cityStr : rawRegionStr;
              const dObj = new Date(String(v.started_at));
              const formattedDateTime = Number.isNaN(dObj.getTime())
                ? String(v.started_at)
                : `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, "0")}-${String(dObj.getDate()).padStart(2, "0")} ${String(dObj.getHours()).padStart(2, "0")}:${String(dObj.getMinutes()).padStart(2, "0")}:${String(dObj.getSeconds()).padStart(2, "0")}`;

              const devType = String(v.device_type || "Desktop");
              const DevIcon = devType === "Mobile" ? Smartphone : devType === "Tablet" ? Tablet : Monitor;
              const devLabel =
                devType === "Mobile"
                  ? t("Mobile", "Telefon", "Телефон")
                  : devType === "Tablet"
                    ? t("Tablet", "Tablet", "Планшет")
                    : t("Desktop", "Bilgisayar", "Компьютер");
              const shortBrowser = String(v.browser || "Browser").replace("Google ", "").replace("Microsoft ", "").replace("Mozilla ", "");

              return (
                <tr key={sid} className={`align-top transition-colors ${isLive ? "bg-emerald-50/30" : "hover:bg-[#F8FBFF]"}`}>
                  {/* 1. Tarih ve Saat */}
                  <td className="py-3.5 pr-3 whitespace-nowrap">
                    <div className="font-mono font-semibold text-[#102B50]">{formattedDateTime}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          CANLI / ONLINE
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#202B38]/55 font-medium">
                          {v.ended_at ? `${t("Exited", "Çıkış", "Выход")}: ${new Date(String(v.ended_at)).toLocaleTimeString()}` : t("Session Ended", "Oturum Kapandı", "Завершён")}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* 2. IP Adresi */}
                  <td className="py-3.5 pr-3 font-mono">
                    <div className="font-bold text-[#102B50] text-[13px]">{String(v.ip_address)}</div>
                    <div className="text-[10px] text-[#202B38]/60 mt-0.5 flex items-center gap-1.5">
                      <span className="px-1.5 py-0.2 rounded bg-[#F4F8FC] border border-[#DCE8F5] text-[#1769D2] font-bold">
                        {String(v.ip_version || "IPv4")}
                      </span>
                      {Boolean(v.isp) && <span className="truncate max-w-[140px]">{String(v.isp)}</span>}
                    </div>
                  </td>

                  {/* 3. Ülke / Bölge / Şehir */}
                  <td className="py-3.5 pr-3">
                    <div className="font-semibold text-[#102B50]">
                      {localizeCountry(countryStr, lang)} / {regionStr} / {cityStr}
                    </div>
                    {Boolean(v.user_email) && (
                      <div className="text-[10px] font-bold text-[#1769D2] mt-0.5">{String(v.user_email)}</div>
                    )}
                  </td>

                  {/* 4. Görüntülenen Sayfa ve Makaleler */}
                  <td className="py-3.5 pr-3">
                    <div className="font-mono font-bold text-[#102B50]">{String(v.current_path || "/")}</div>
                    <button
                      type="button"
                      onClick={() => setExpandedPages((prev) => ({ ...prev, [sid]: !prev[sid] }))}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#1769D2] hover:underline"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {t(`View Pages (${pagesViewed.length})`, `Sayfaları Gör (${pagesViewed.length})`, `Страницы (${pagesViewed.length})`)}
                    </button>
                    {isExpanded && (
                      <div className="mt-2 p-2.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-1.5 max-w-xs">
                        {pagesViewed.map((pg, idx) => (
                          <div key={`${pg.path}-${idx}`} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-[#102B50] truncate">{pg.path}</span>
                            <span className="text-[#1769D2] font-bold shrink-0">
                              {pg.views}× · {formatDuration(pg.dwell_sec, lang)}
                            </span>
                          </div>
                        ))}
                        <div className="pt-1 border-t border-[#DCE8F5] text-[10px] text-[#202B38]/75">
                          <strong>{t("Last Action:", "Son İşlem:", "Действие:")}</strong> {String(v.last_action || "page_view")}
                        </div>
                      </div>
                    )}
                  </td>

                  {/* 5. Geçirdiği Süre */}
                  <td className="py-3.5 pr-3 font-extrabold text-[#102B50] whitespace-nowrap">
                    {formatDuration(Number(v.total_duration_sec || 0), lang)}
                  </td>

                  {/* 6. Cihaz / Tarayıcı / İS */}
                  <td className="py-3.5 pr-3">
                    <div className="inline-flex items-center gap-1.5 font-bold text-[#102B50]">
                      <DevIcon className="w-3.5 h-3.5 text-[#1769D2]" />
                      {devLabel}
                    </div>
                    <div className="text-[11px] text-[#202B38]/65 mt-0.5">
                      {shortBrowser} • {String(v.os || "OS")}
                      {v.screen_resolution && String(v.screen_resolution) !== "Unknown" ? ` · ${String(v.screen_resolution)}` : ""}
                    </div>
                  </td>

                  {/* 7. Ziyaret Sayısı & Eylem */}
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1.5">
                      {isRepeat ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-50 border border-amber-300 text-amber-800 font-extrabold text-[10px] tracking-wide">
                          {t(`REPEAT (#${visitNum})`, `TEKRAR (#${visitNum})`, `ПОВТОР (#${visitNum})`)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#EAF3FD] border border-[#BFE0FF] text-[#1769D2] font-extrabold text-[10px] tracking-wide">
                          {t("NEW", "YENİ", "НОВЫЙ")}
                        </span>
                      )}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSessionInspector(v)}
                          className="px-2 py-0.5 rounded bg-[#F4F8FC] border border-[#DCE8F5] text-[10px] font-bold text-[#1769D2] hover:bg-[#EAF3FD]"
                        >
                          {t("Timeline", "Detay", "Детали")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            postAction(
                              { action: "block_ip", ipAddress: v.ip_address, reason: "Blocked from Visitor Monitor" },
                              `Blocked IP ${String(v.ip_address)}`
                            )
                          }
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-red-50 text-red-700 text-[10px] font-bold hover:bg-red-100"
                        >
                          <ShieldBan className="w-3 h-3" /> Block
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 7. VISITOR & SESSION INSPECTOR MODAL */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-[#102B50]/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSelectedSession(null)}>
          <div
            className="bg-white rounded-3xl border border-[#DCE8F5] shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#F4F8FC] border-b border-[#E2ECF7] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase text-[#1769D2]">Visitor &amp; Session Inspector</div>
                <div className="text-sm font-extrabold text-[#102B50]">
                  {String(selectedSession.ip_address)} ({String(selectedSession.country)} / {String(selectedSession.city)})
                </div>
              </div>
              <button type="button" onClick={() => setSelectedSession(null)} className="p-2 rounded-xl hover:bg-white text-[#102B50]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5]">
                <div><strong>Visitor ID:</strong> <span className="font-mono">{String(selectedSession.visitor_id)}</span></div>
                <div><strong>ISP / Network:</strong> {String(selectedSession.isp || "—")}</div>
                <div><strong>Browser &amp; Version:</strong> {String(selectedSession.browser)} {String(selectedSession.browser_version || "")}</div>
                <div><strong>OS &amp; Screen:</strong> {String(selectedSession.os)} ({String(selectedSession.screen_resolution || "—")})</div>
                <div><strong>First Visit:</strong> {formatLocalTime(selectedSession.visitor_first_seen_at)}</div>
                <div><strong>Last Seen:</strong> {formatLocalTime(selectedSession.last_seen_at)}</div>
                <div><strong>Total Sessions:</strong> {String(selectedSession.visitor_total_sessions || 1)}</div>
                <div>
                  <strong>Approx Coords:</strong>{" "}
                  {selectedSession.approx_lat ? `${String(selectedSession.approx_lat)}, ${String(selectedSession.approx_lng)}` : "Timezone/LAN Only"}
                </div>
              </div>

              <div>
                <h4 className="font-extrabold text-[#102B50] mb-2">Chronological Action Timeline ({sessionTimeline.length})</h4>
                {timelineLoading ? (
                  <p className="text-[#202B38]/60">Loading actions...</p>
                ) : (
                  <div className="space-y-2">
                    {sessionTimeline.map((ev) => (
                      <div key={String(ev.id)} className="p-2.5 rounded-xl border border-[#E2ECF7] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-[#1769D2] mr-2">[{String(ev.event_type)}]</span>
                          <span className="font-mono text-[#102B50]">{String(ev.path)}</span>
                          {Boolean(ev.from_path) && <span className="text-[#202B38]/60 ml-1">(from {String(ev.from_path)})</span>}
                          {Boolean(ev.element_label) && <span className="text-emerald-700 font-semibold ml-2">→ {String(ev.element_label)}</span>}
                          {Number(ev.duration_sec) > 0 && <span className="text-[#202B38]/60 ml-2">+{String(ev.duration_sec)}s</span>}
                        </div>
                        <span className="text-[10px] font-mono text-[#202B38]/60 shrink-0">
                          {new Date(String(ev.created_at)).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
