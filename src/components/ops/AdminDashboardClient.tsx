"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Truck,
  FileSpreadsheet,
  FileDown,
  LogOut,
  Plus,
  KeyRound,
  BarChart3,
  CheckCircle2,
  FileText,
  Newspaper,
  Inbox,
  Palette,
  Radio,
  Sliders,
  Bot,
  BrainCircuit,
  Power,
  Wrench,
  ImagePlus,
} from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { ThemeSwitcher } from "@/components/ThemeProvider";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { useSiteConfig, type SiteConfigType } from "@/components/SiteConfigProvider";
import type { FeatureControlItem } from "@/lib/feature-controls-defaults";
import AdminSiteCmsTab from "@/components/ops/AdminSiteCmsTab";
import AdminLogoManagerTab from "@/components/ops/AdminLogoManagerTab";
import AdminVisitorsTab from "@/components/ops/AdminVisitorsTab";
import AdminSecurityTab from "@/components/ops/AdminSecurityTab";
import AdminTruckSalesTab from "@/components/ops/AdminTruckSalesTab";
import AdminFeatureControlsTab from "@/components/ops/AdminFeatureControlsTab";
import AdminTelegramTab, { type TelegramAdminStatus } from "@/components/ops/AdminTelegramTab";
import AdminAiTrainingTab from "@/components/ops/AdminAiTrainingTab";
import AdminCrmTab, { type TruckSellRequestRecord } from "@/components/ops/AdminCrmTab";
import type { AiChatLogEntry, AiKnowledgeEntry } from "@/lib/ai-engine";
import type { TruckListing } from "@/lib/truck-listings";

interface AdminOverviewData {
  session: { uid: number; email: string; name: string; role: "admin" | "dispatcher" };
  shipments: Array<Record<string, unknown>>;
  customers: Array<Record<string, unknown>>;
  drivers: Array<Record<string, unknown>>;
  trucks: Array<Record<string, unknown>>;
  truckListings: TruckListing[];
  featureControls: FeatureControlItem[];
  quotes: Array<Record<string, unknown>>;
  invoices: Array<Record<string, unknown>>;
  documents: Array<Record<string, unknown>>;
  inquiries: Array<Record<string, unknown>>;
  applications: Array<Record<string, unknown>>;
  truckSellRequests?: TruckSellRequestRecord[];
  blogPosts: Array<Record<string, unknown>>;
  users: Array<Record<string, unknown>>;
  pricingRules: Record<string, number>;
  auditLogs: Array<Record<string, unknown>>;
  analyticsSummary: Array<{ event_type: string; path: string; total: number }>;
  siteConfig: SiteConfigType;
  managedServices: Array<Record<string, unknown>>;
  campaigns: Array<Record<string, unknown>>;
  customPages: Array<Record<string, unknown>>;
  visitorSessions: Array<Record<string, unknown>>;
  activeVisitors: Array<Record<string, unknown>>;
  visitorEvents: Array<Record<string, unknown>>;
  topPages: Array<{ path: string; views: number; avg_duration: number | null }>;
  topButtons: Array<{ element_label: string; path: string; clicks: number }>;
  dailyTraffic: Array<{ period?: string; day?: string; sessions: number; page_views: number; clicks: number }>;
  analyticsSummaryData?: { activeVisitorsCount: number; activeSessionsCount: number; totalUniqueVisitors: number; totalSessions: number };
  authSessions: Array<Record<string, unknown>>;
  securityAlerts: Array<Record<string, unknown>>;
  blockedIps: Array<Record<string, unknown>>;
  adminIpAllowlist: Array<Record<string, unknown>>;
  telegramStatus?: TelegramAdminStatus;
  aiKnowledge?: AiKnowledgeEntry[];
  aiChatLogs?: AiChatLogEntry[];
}

export default function AdminDashboardClient({ adminToken }: { adminToken: string }) {
  const router = useRouter();
  const { tr, lang } = useLanguage();
  const { broadcastControls } = useFeatureControls();
  const { siteConfig: liveSiteConfig, refreshSiteConfig } = useSiteConfig();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"crm" | "logos" | "site" | "buttons" | "telegram" | "ai_training" | "visitors" | "overview" | "shipments" | "truck_sales" | "finance" | "leads" | "cms" | "security">("visitors");
  const [notice, setNotice] = useState("");
  const [rotatedLink, setRotatedLink] = useState("");
  const [liveAutoSync, setLiveAutoSync] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState("");

  const [newShip, setNewShip] = useState({
    customerId: "",
    driverId: "",
    truckId: "",
    serviceType: "Full Truckload (FTL)",
    status: "Pending",
    originCity: "Chicago",
    originState: "IL",
    destCity: "Atlanta",
    destState: "GA",
    weightLbs: 34000,
    cargoType: "Commercial Palletized Freight",
    distanceMiles: 716,
    estimatedDelivery: "2026-12-22 14:00",
  });

  const [newTruck, setNewTruck] = useState({
    unitNumber: "",
    makeModel: "Freightliner Cascadia 126",
    year: 2026,
    vin: "",
    licensePlate: "",
    equipmentType: "53ft Dry Van",
    eldDeviceId: "",
  });

  const [rulesForm, setRulesForm] = useState({
    baseRatePerMile: 2.65,
    minCharge: 650,
    fuelSurchargePct: 18.5,
    expressMultiplier: 1.28,
    priorityMultiplier: 1.58,
    reeferSurchargePct: 16,
    hazmatSurchargePct: 22,
  });

  const [blogForm, setBlogForm] = useState({
    title: "",
    category: "Operations",
    excerpt: "",
    content: "",
    imageUrl: "/images/hero-semi-truck.jpg",
  });

  const [newInv, setNewInv] = useState({
    customerId: "1",
    amountUsd: 2850,
    dueDate: "2027-01-20",
  });

  async function loadAll(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/overview`, { cache: "no-store" });
      if (res.status === 401 || res.status === 404) {
        router.refresh();
        return;
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
      setLastSyncedAt(new Date().toLocaleTimeString());
      if (json.pricingRules && !silent) {
        setRulesForm({
          baseRatePerMile: Number(json.pricingRules.base_rate_per_mile),
          minCharge: Number(json.pricingRules.min_charge),
          fuelSurchargePct: Number(json.pricingRules.fuel_surcharge_pct),
          expressMultiplier: Number(json.pricingRules.express_multiplier),
          priorityMultiplier: Number(json.pricingRules.priority_multiplier),
          reeferSurchargePct: Number(json.pricingRules.reefer_surcharge_pct),
          hazmatSurchargePct: Number(json.pricingRules.hazmat_surcharge_pct),
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  useEffect(() => {
    if (!liveAutoSync) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadAll(true);
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken, liveAutoSync]);

  async function postAction(payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/overview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      error?: string;
      newAdminPath?: string;
      newDriverPath?: string;
      newCustomerPath?: string;
      trackingNumber?: string;
      totpSecret?: string;
      otpAuthUri?: string;
      backupCodes?: string[];
      featureControls?: FeatureControlItem[];
    };
    if (!res.ok) {
      setNotice(json.error || "Operation failed.");
      return null;
    }
    if (Array.isArray(json.featureControls)) {
      broadcastControls(json.featureControls);
    }
    const actionName = String(payload.action || "");
    if (
      [
        "save_site_config",
        "upsert_service",
        "delete_service",
        "update_service_image",
        "upsert_campaign",
        "delete_campaign",
        "upsert_custom_page",
        "delete_custom_page",
      ].includes(actionName)
    ) {
      await refreshSiteConfig();
    }
    setNotice(successMsg);
    await loadAll(true);
    return json;
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center text-sm text-[#102B50]">
        Loading Super Admin Control Center...
      </div>
    );
  }

  const exportUrl = (dataset: string, format: string) =>
    `/api/ops/${encodeURIComponent(adminToken)}/export?dataset=${dataset}&format=${format}&lang=${lang}`;

  const unresolvedAlerts = data.securityAlerts.filter((a) => !a.resolved).length;
  const siteMaintCtrl = (data.featureControls || []).find((c) => c.control_key === "site_maintenance_mode");
  const isSiteMaintenanceOn = Boolean(siteMaintCtrl?.is_enabled);

  async function toggleGlobalMaintenance() {
    if (data?.session.role !== "admin") return;
    const nextState = !isSiteMaintenanceOn;
    await postAction(
      {
        action: "toggle_feature_control",
        controlKey: "site_maintenance_mode",
        isEnabled: nextState,
      },
      nextState
        ? lang === "tr"
          ? "Site Güncelleme Modu AÇILDI — Ziyaretçilere logolu İngilizce bakım ekranı gösteriliyor."
          : "Site Maintenance Mode ENABLED — visitors now see the branded update screen."
        : lang === "tr"
          ? "Site Güncelleme Modu KAPATILDI — Web sitesi ziyaretçilere tekrar açıldı."
          : "Site Maintenance Mode DISABLED — website is back live."
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#202B38]">
      <header className="bg-white border-b border-[#E2ECF7] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={liveSiteConfig.brandAssets?.adminPortalLogoUrl || liveSiteConfig.logoUrl || "/images/turan-union-logo.jpg"}
              alt={liveSiteConfig.brandName || "Turan Union Logistics Inc"}
              className="tu-brand-logo-img h-9 sm:h-10 w-auto max-w-[165px] object-contain rounded-lg bg-white border border-[#E2ECF7] px-1.5 py-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#102B50] truncate">SUPER ADMIN CONTROL CENTER</div>
              <div className="text-[11px] text-[#1769D2] font-semibold truncate">
                {data.session.name} ({data.session.role.toUpperCase()}) · {data.activeVisitors.length} Live Now
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher compact />
            <a href={exportUrl("shipments", "xlsx")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#102B50] hover:bg-[#EAF2FB]">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> {tr("Excel")}
            </a>
            <a href={exportUrl("shipments", "pdf")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#102B50] hover:bg-[#EAF2FB]">
              <FileDown className="w-3.5 h-3.5 text-[#1769D2]" /> {tr("PDF Report")}
            </a>
            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102B50] text-white text-xs font-bold">
              <LogOut className="w-3.5 h-3.5" /> {tr("Lock & Sign Out")}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {data.session.role === "admin" && (
          <div
            className={`rounded-2xl p-4 sm:p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
              isSiteMaintenanceOn
                ? "bg-amber-50 border-amber-400 shadow-md"
                : "enterprise-card border-[#D4E4F7]"
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  isSiteMaintenanceOn ? "bg-amber-500 text-white animate-pulse" : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {isSiteMaintenanceOn ? <Wrench className="w-5 h-5" /> : <Power className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#102B50]">
                    {lang === "tr"
                      ? "Site Güncelleme / Bakım Modu"
                      : lang === "ru"
                        ? "Режим обновления сайта"
                        : "Global Site Update Mode"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      isSiteMaintenanceOn
                        ? "bg-amber-500 text-white"
                        : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {isSiteMaintenanceOn
                      ? lang === "tr"
                        ? "ON — GÜNCELLENİYOR"
                        : "ON — UPDATING"
                      : lang === "tr"
                        ? "OFF — SİTE YAYINDA"
                        : "OFF — LIVE"}
                  </span>
                </div>
                <p className="text-xs text-[#202B38]/75 mt-0.5">
                  {isSiteMaintenanceOn
                    ? lang === "tr"
                      ? 'Ziyaretçiler şu anda logonuz ile birlikte İngilizce "The Website Is Currently Being Updated" ekranını görüyor. Admin Paneli açık kalır.'
                      : 'Visitors currently see the branded "The Website Is Currently Being Updated" screen. Admin Panel remains accessible.'
                    : lang === "tr"
                      ? "Siteyi bakıma alıp güncelleme yapmak istediğinizde bu büyük anahtarı ON konumuna getirerek tek tıkla ziyaretçilere güncelleme ekranı gösterebilirsiniz."
                      : 'Turn this switch ON whenever you want to display the branded "Website Update in Progress" notice to visitors.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void toggleGlobalMaintenance()}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-extrabold shadow-sm shrink-0 transition-all cursor-pointer ${
                isSiteMaintenanceOn
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-[#102B50] hover:bg-amber-600 text-white"
              }`}
            >
              <Power className="w-4 h-4" />
              {isSiteMaintenanceOn
                ? lang === "tr"
                  ? "OFF YAP (SİTEYİ AÇ)"
                  : "TURN OFF (GO LIVE)"
                : lang === "tr"
                  ? "ON YAP (GÜNCELLEME MODU)"
                  : "TURN ON (SITE UPDATE)"}
            </button>
          </div>
        )}

        {notice && (
          <div className="p-4 rounded-2xl bg-white border border-[#1769D2]/40 text-xs font-semibold text-[#102B50] flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-[#1769D2]" />
            {notice}
          </div>
        )}

        {/* SUPER ADMIN KPI STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: "Live Visitors", val: data.analyticsSummaryData?.activeVisitorsCount ?? data.activeVisitors.length, accent: true },
            { label: "Total Sessions", val: data.analyticsSummaryData?.totalSessions ?? data.visitorSessions.length },
            { label: tr("Shipments"), val: data.shipments.length },
            { label: tr("Customers"), val: data.customers.length },
            { label: tr("Fleet Trucks"), val: data.trucks.length },
            { label: tr("Quotations"), val: data.quotes.length },
            { label: tr("Inquiries"), val: data.inquiries.length },
            { label: "Security Alerts", val: unresolvedAlerts, danger: unresolvedAlerts > 0 },
          ].map((k) => (
            <div key={k.label} className={`enterprise-card rounded-2xl p-3.5 ${k.danger ? "border-red-300 bg-red-50/40" : ""}`}>
              <div className={`text-[10px] font-bold uppercase ${k.danger ? "text-red-600" : k.accent ? "text-emerald-700" : "text-[#1769D2]"}`}>
                {k.label}
              </div>
              <div className="text-2xl font-extrabold text-[#102B50] mt-1">{k.val}</div>
            </div>
          ))}
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "visitors", label: lang === "tr" ? "Canlı Ziyaretçiler & Analitik" : lang === "ru" ? "Посетители и аналитика" : "Live Visitors & Analytics", icon: Radio },
            { id: "crm", label: lang === "tr" ? "CRM Merkezi (Canlı Talepler)" : lang === "ru" ? "CRM-центр (Заявки)" : "CRM Center (All Leads)", icon: Inbox },
            { id: "buttons", label: lang === "tr" ? "Buton & Özellik Yönetimi" : lang === "ru" ? "Управление кнопками (ON/OFF)" : "Button & Feature Control", icon: Sliders },
            { id: "telegram", label: lang === "tr" ? "Telegram Bot Merkezi" : lang === "ru" ? "Telegram Боты" : "Telegram Bot Center", icon: Bot },
            { id: "ai_training", label: lang === "tr" ? "AI Asistan Eğitimi" : lang === "ru" ? "Обучение ИИ" : "AI Training Center", icon: BrainCircuit },
            { id: "logos", label: lang === "tr" ? "Logolar & Görseller" : lang === "ru" ? "Логотипы и медиа" : "Logos & Media", icon: ImagePlus },
            { id: "site", label: lang === "tr" ? "Tam Site Kontrolü (CMS & Tasarım)" : lang === "ru" ? "Управление сайтом (CMS)" : "Full Site Control (CMS & Design)", icon: Palette },
            { id: "shipments", label: lang === "tr" ? "Sevkiyat, Filo ve Sürücüler" : lang === "ru" ? "Грузы, автопарк и водители" : "Shipments, Fleet & Drivers", icon: Truck },
            { id: "truck_sales", label: lang === "tr" ? "Truck İlan Yönetimi" : lang === "ru" ? "Продажа тягачей (Иланы)" : "Truck Sales Management", icon: Plus },
            { id: "finance", label: tr("Quotes, Invoices & Docs"), icon: FileText },
            { id: "cms", label: tr("Blog CMS & Tariff Rules"), icon: Newspaper },
            { id: "security", label: lang === "tr" ? "Güvenlik, Oturumlar, RBAC & Linkler" : lang === "ru" ? "Безопасность, сессии и ссылки" : "Security, Sessions, RBAC & Links", icon: KeyRound },
            { id: "overview", label: tr("Overview & Analytics"), icon: BarChart3 },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id ? "bg-[#102B50] text-white" : "bg-white border border-[#E2ECF7] text-[#102B50] hover:bg-[#EAF2FB]"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB: LIVE VISITORS & ANALYTICS */}
        {tab === "visitors" && (
          <AdminVisitorsTab
            adminToken={adminToken}
            role={data.session.role}
            postAction={postAction}
          />
        )}

        {/* TAB: BUTTON & FEATURE MANAGEMENT SYSTEM (SUPER ADMIN ONLY) */}
        {tab === "buttons" && (
          <AdminFeatureControlsTab
            role={data.session.role}
            controls={data.featureControls || []}
            postAction={postAction}
          />
        )}

        {/* TAB: AI LOGISTICS ASSISTANT TRAINING CENTER */}
        {tab === "ai_training" && (
          <AdminAiTrainingTab
            knowledge={data.aiKnowledge || []}
            chatLogs={data.aiChatLogs || []}
            postAction={postAction}
          />
        )}

        {/* TAB: TELEGRAM COMMAND & PORTAL BOT CENTER */}
        {tab === "telegram" && (
          <AdminTelegramTab
            role={data.session.role}
            telegramStatus={data.telegramStatus}
            postAction={postAction}
          />
        )}

        {/* TAB: TRUCK İLAN YÖNETİMİ (TRUCKS FOR SALE) */}
        {tab === "truck_sales" && (
          <AdminTruckSalesTab
            adminToken={adminToken}
            listings={data.truckListings || []}
            postAction={postAction}
          />
        )}

        {/* TAB: LOGO & BRAND MEDIA CONTROL CENTER */}
        {tab === "logos" && (
          <AdminLogoManagerTab
            adminToken={adminToken}
            siteConfig={data.siteConfig}
            services={data.managedServices}
            postAction={postAction}
          />
        )}

        {/* TAB: FULL SITE CONTROL (CMS, DESIGN, SERVICES, CAMPAIGNS, CUSTOM PAGES) */}
        {tab === "site" && (
          <AdminSiteCmsTab
            siteConfig={data.siteConfig}
            services={data.managedServices}
            campaigns={data.campaigns}
            customPages={data.customPages}
            onOpenLogoManager={() => setTab("logos")}
            postAction={postAction}
          />
        )}

        {/* TAB: SECURITY, SESSIONS, RBAC & CRYPTO LINKS */}
        {tab === "security" && (
          <AdminSecurityTab
            adminToken={adminToken}
            users={data.users}
            authSessions={data.authSessions}
            securityAlerts={data.securityAlerts}
            blockedIps={data.blockedIps}
            adminIpAllowlist={data.adminIpAllowlist || []}
            auditLogs={data.auditLogs}
            rotatedLink={rotatedLink}
            setRotatedLink={setRotatedLink}
            postAction={postAction}
          />
        )}

        {/* TAB: OVERVIEW */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 enterprise-card rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#102B50] mb-4">{tr("Fleet & Driver Readiness")}</h2>
              <div className="space-y-3">
                {data.trucks.map((t) => (
                  <div key={String(t.id)} className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#102B50]">{String(t.unit_number)} — {String(t.make_model)} ({String(t.year)})</div>
                      <div className="text-[#202B38]/70">{String(t.equipment_type)} · ELD: {String(t.eld_device_id || "Ready")}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#DCE8F5] font-bold text-[#1769D2] uppercase text-[10px]">
                      {String(t.status)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 enterprise-card rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#102B50] mb-4">{tr("Website & Platform Analytics")}</h2>
              <div className="space-y-2.5">
                {data.analyticsSummary.map((a, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-[#F0F5FB]">
                    <div><span className="font-bold text-[#102B50]">{a.event_type}</span> <span className="text-[#202B38]/65">({a.path})</span></div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F8FC] text-[#1769D2] font-bold">{a.total}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: SHIPMENTS, FLEET & DRIVERS */}
        {tab === "shipments" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction({ action: "create_shipment", ...newShip }, "New shipment dispatched.");
              }}
              className="enterprise-card rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#102B50] flex items-center gap-2"><Plus className="w-4 h-4 text-[#1769D2]" /> {tr("Create & Dispatch New Shipment")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select value={newShip.customerId} onChange={(e) => setNewShip({ ...newShip, customerId: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="">Customer...</option>
                  {data.customers.map((c) => <option key={String(c.id)} value={String(c.id)}>{String(c.company_name)}</option>)}
                </select>
                <select value={newShip.driverId} onChange={(e) => setNewShip({ ...newShip, driverId: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="">Driver...</option>
                  {data.drivers.map((d) => <option key={String(d.id)} value={String(d.id)}>{String(d.name)}</option>)}
                </select>
                <select value={newShip.truckId} onChange={(e) => setNewShip({ ...newShip, truckId: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7] bg-white">
                  <option value="">Truck...</option>
                  {data.trucks.map((t) => <option key={String(t.id)} value={String(t.id)}>{String(t.unit_number)}</option>)}
                </select>
                <input type="text" value={newShip.serviceType} onChange={(e) => setNewShip({ ...newShip, serviceType: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <input type="text" value={newShip.originCity} onChange={(e) => setNewShip({ ...newShip, originCity: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="text" value={newShip.originState} onChange={(e) => setNewShip({ ...newShip, originState: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="text" value={newShip.destCity} onChange={(e) => setNewShip({ ...newShip, destCity: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="text" value={newShip.destState} onChange={(e) => setNewShip({ ...newShip, destState: e.target.value })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="number" value={newShip.weightLbs} onChange={(e) => setNewShip({ ...newShip, weightLbs: Number(e.target.value) })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                <input type="number" value={newShip.distanceMiles} onChange={(e) => setNewShip({ ...newShip, distanceMiles: Number(e.target.value) })} className="px-3 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold">{tr("Create Shipment")}</button>
            </form>

            {/* Fleet & Drivers Management */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="enterprise-card rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-[#102B50]">Fleet Trucks Management</h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await postAction({ action: "create_truck", ...newTruck }, "Truck added.");
                    setNewTruck({ unitNumber: "", makeModel: "Freightliner Cascadia 126", year: 2026, vin: "", licensePlate: "", equipmentType: "53ft Dry Van", eldDeviceId: "" });
                  }}
                  className="grid grid-cols-3 gap-2 text-xs"
                >
                  <input required type="text" value={newTruck.unitNumber} onChange={(e) => setNewTruck({ ...newTruck, unitNumber: e.target.value })} placeholder="Unit # (TU-812)" className="px-2.5 py-2 rounded-xl border border-[#D4E4F7]" />
                  <input required type="text" value={newTruck.vin} onChange={(e) => setNewTruck({ ...newTruck, vin: e.target.value })} placeholder="VIN" className="px-2.5 py-2 rounded-xl border border-[#D4E4F7]" />
                  <input required type="text" value={newTruck.licensePlate} onChange={(e) => setNewTruck({ ...newTruck, licensePlate: e.target.value })} placeholder="Plate" className="px-2.5 py-2 rounded-xl border border-[#D4E4F7]" />
                  <button type="submit" className="col-span-3 py-2 rounded-xl bg-[#102B50] text-white font-bold">+ Add Fleet Truck</button>
                </form>
                <div className="space-y-2 text-xs">
                  {data.trucks.map((t) => (
                    <div key={String(t.id)} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#102B50]">{String(t.unit_number)} · {String(t.make_model)}</div>
                        <div className="text-[10px] text-[#202B38]/65">{String(t.vin)} · {String(t.license_plate)}</div>
                      </div>
                      <select defaultValue={String(t.status)} onChange={(e) => postAction({ action: "update_truck_status", truckId: t.id, status: e.target.value }, "Truck updated.")} className="px-2 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold">
                        <option value="active">active</option>
                        <option value="idle">idle</option>
                        <option value="maintenance">maintenance</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="enterprise-card rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-[#102B50]">Drivers &amp; Vehicle Assignment</h3>
                <div className="space-y-2.5 text-xs">
                  {data.drivers.map((d) => (
                    <div key={String(d.id)} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#102B50]">{String(d.name)}</div>
                        <div className="text-[10px] text-[#202B38]/65">{String(d.license_number)} · GPS Consent: {d.location_consent ? "Yes" : "No"}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          defaultValue={String(d.truck_id || "")}
                          onChange={(e) => postAction({ action: "assign_driver_truck", driverId: d.id, truckId: e.target.value ? Number(e.target.value) : null, status: d.status }, "Driver truck assigned.")}
                          className="px-2 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold"
                        >
                          <option value="">No Truck</option>
                          {data.trucks.map((t) => <option key={String(t.id)} value={String(t.id)}>{String(t.unit_number)}</option>)}
                        </select>
                        <select
                          defaultValue={String(d.status)}
                          onChange={(e) => postAction({ action: "assign_driver_truck", driverId: d.id, truckId: d.truck_id || null, status: e.target.value }, "Driver status updated.")}
                          className="px-2 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold"
                        >
                          <option value="available">available</option>
                          <option value="on_route">on_route</option>
                          <option value="off_duty">off_duty</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="enterprise-card rounded-2xl p-4 sm:p-6 overflow-x-auto">
              <h3 className="text-base font-bold text-[#102B50] mb-4">{tr("Manage Active & Historical Shipments")}</h3>
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2ECF7] text-[#202B38]/65">
                    <th className="pb-3">{tr("Tracking #")}</th>
                    <th className="pb-3">{tr("Lane")}</th>
                    <th className="pb-3">{tr("Status Control")}</th>
                    <th className="pb-3">{tr("Driver / Truck")}</th>
                    <th className="pb-3">{tr("Current Location")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F5FB]">
                  {data.shipments.map((s) => (
                    <tr key={String(s.id)}>
                      <td className="py-3 font-bold text-[#1769D2]">{String(s.tracking_number)}</td>
                      <td className="py-3">{String(s.origin_city)}, {String(s.origin_state)} → {String(s.dest_city)}, {String(s.dest_state)}</td>
                      <td className="py-3">
                        <select
                          defaultValue={String(s.status)}
                          onChange={(e) =>
                            postAction({ action: "update_shipment", shipmentId: s.id, status: e.target.value, currentLocation: String(s.current_location), driverId: s.driver_id, truckId: s.truck_id }, "Updated.")
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold text-[#102B50]"
                        >
                          {["Pending", "Picked Up", "In Transit", "At Distribution Center", "Out for Delivery", "Delivered"].map((st) => (
                            <option key={st} value={st}>{tr(st)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-[#102B50]">{s.truck_unit ? `${String(s.truck_unit)} · ${String(s.driver_name || "")}` : "—"}</td>
                      <td className="py-3 text-[#202B38]/75">{String(s.current_location)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: QUOTES, INVOICES & DOCUMENTS */}
        {tab === "finance" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <a href={exportUrl("quotes", "xlsx")} className="px-4 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">{tr("Quotations")} (.xlsx)</a>
              <a href={exportUrl("invoices", "xlsx")} className="px-4 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">{tr("Invoices")} (.xlsx)</a>
              <a href={exportUrl("invoices", "pdf")} className="px-4 py-2 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]">{tr("Invoices")} (.pdf)</a>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="enterprise-card rounded-2xl p-6">
                <h2 className="text-base font-bold text-[#102B50] mb-4">{tr("Freight Quotations")}</h2>
                <div className="space-y-3">
                  {data.quotes.map((q) => (
                    <div key={String(q.id)} className="p-4 rounded-xl border border-[#E2ECF7] flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <div className="font-bold text-[#102B50]">{String(q.quote_number)} — ${Number(q.estimated_cost).toFixed(2)}</div>
                        <div className="text-[#202B38]/70">{String(q.origin)} → {String(q.destination)} ({String(q.contact_name)})</div>
                      </div>
                      <select defaultValue={String(q.status)} onChange={(e) => postAction({ action: "update_quote_status", quoteId: q.id, status: e.target.value }, "Updated.")} className="px-2.5 py-1 text-xs rounded-lg border border-[#D4E4F7] bg-white font-semibold">
                        <option value="submitted">submitted</option>
                        <option value="approved">approved</option>
                        <option value="converted">converted</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <div className="enterprise-card rounded-2xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#102B50]">{tr("Invoices & Billing")}</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await postAction({ action: "create_invoice", customerId: newInv.customerId, amountUsd: newInv.amountUsd, dueDate: newInv.dueDate }, "Invoice issued.");
                  }}
                  className="grid grid-cols-3 gap-2"
                >
                  <select value={newInv.customerId} onChange={(e) => setNewInv({ ...newInv, customerId: e.target.value })} className="px-2.5 py-2 text-xs rounded-xl border border-[#D4E4F7] bg-white">
                    {data.customers.map((c) => <option key={String(c.id)} value={String(c.id)}>{String(c.company_name)}</option>)}
                  </select>
                  <input type="number" value={newInv.amountUsd} onChange={(e) => setNewInv({ ...newInv, amountUsd: Number(e.target.value) })} className="px-2.5 py-2 text-xs rounded-xl border border-[#D4E4F7]" />
                  <button type="submit" className="px-3 py-2 rounded-xl bg-[#1769D2] text-white text-xs font-bold">+ Issue</button>
                </form>
                <div className="space-y-2.5">
                  {data.invoices.map((inv) => (
                    <div key={String(inv.id)} className="p-3.5 rounded-xl border border-[#E2ECF7] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-[#102B50]">{String(inv.invoice_number)} · ${Number(inv.amount_usd).toFixed(2)}</div>
                        <div className="text-[#202B38]/65">{String(inv.company_name || "")} · {String(inv.due_date)}</div>
                      </div>
                      <select defaultValue={String(inv.status)} onChange={(e) => postAction({ action: "update_invoice_status", invoiceId: inv.id, status: e.target.value }, "Updated.")} className="px-2.5 py-1 rounded-lg border border-[#D4E4F7] bg-white font-semibold">
                        <option value="unpaid">unpaid</option>
                        <option value="paid">paid</option>
                        <option value="overdue">overdue</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: LIVE UNIFIED CRM CENTER */}
        {(tab === "crm" || tab === "leads") && (
          <AdminCrmTab
            quotes={data.quotes || []}
            inquiries={data.inquiries || []}
            applications={data.applications || []}
            truckSellRequests={data.truckSellRequests || []}
            lastSyncedAt={lastSyncedAt}
            liveAutoSync={liveAutoSync}
            onToggleLiveSync={() => setLiveAutoSync((v) => !v)}
            onManualRefresh={() => loadAll(true)}
            onOpenTruckSalesTab={() => setTab("truck_sales")}
            postAction={postAction}
          />
        )}

        {/* TAB: BLOG & PRICING RULES */}
        {tab === "cms" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 enterprise-card rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#102B50]">{tr("Configurable Freight Pricing Rules")}</h2>
              <form onSubmit={(e) => { e.preventDefault(); postAction({ action: "save_pricing_rules", ...rulesForm }, "Pricing rules saved."); }} className="space-y-3 text-xs">
                {[
                  { key: "baseRatePerMile", label: "Base Rate ($/mi)" },
                  { key: "minCharge", label: "Min Charge ($)" },
                  { key: "fuelSurchargePct", label: "Fuel Surcharge (%)" },
                  { key: "expressMultiplier", label: "Express x" },
                  { key: "priorityMultiplier", label: "Priority x" },
                  { key: "reeferSurchargePct", label: "Reefer (%)" },
                  { key: "hazmatSurchargePct", label: "Hazmat (%)" },
                ].map((f) => (
                  <div key={f.key} className="flex items-center justify-between gap-3">
                    <label className="font-semibold text-[#102B50]">{f.label}</label>
                    <input type="number" step="0.01" value={rulesForm[f.key as keyof typeof rulesForm]} onChange={(e) => setRulesForm({ ...rulesForm, [f.key]: Number(e.target.value) })} className="w-28 px-3 py-1.5 rounded-xl border border-[#D4E4F7] text-right font-bold" />
                  </div>
                ))}
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1769D2] text-white font-bold">{tr("Save Pricing Rules")}</button>
              </form>
            </div>
            <div className="lg:col-span-7 enterprise-card rounded-2xl p-6 space-y-5">
              <h2 className="text-base font-bold text-[#102B50]">{tr("Publish Logistics News / Blog Article")}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postAction({ action: "create_blog_post", ...blogForm }, "Published.");
                  if (ok) setBlogForm({ title: "", category: "Operations", excerpt: "", content: "", imageUrl: "/images/hero-semi-truck.jpg" });
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required type="text" value={blogForm.title} onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })} placeholder="Title" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
                  <input required type="text" value={blogForm.category} onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })} placeholder="Category" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
                </div>
                <input required type="text" value={blogForm.excerpt} onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })} placeholder="Excerpt" className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
                <textarea required rows={4} value={blogForm.content} onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })} placeholder="Content..." className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#102B50] text-white font-bold">{tr("Publish Article")}</button>
              </form>
              <div className="space-y-2 pt-3 border-t border-[#E2ECF7]">
                {data.blogPosts.map((p) => (
                  <div key={String(p.id)} className="flex items-center justify-between text-xs py-2">
                    <span className="font-bold text-[#102B50]">{String(p.title)}</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => postAction({ action: "toggle_blog_publish", postId: p.id, published: !Boolean(p.published) }, "Updated.")} className="px-3 py-1 rounded-lg border border-[#D4E4F7] font-semibold text-[#1769D2]">
                        {p.published ? tr("Published") : tr("Draft")}
                      </button>
                      <button type="button" onClick={() => postAction({ action: "delete_blog_post", postId: p.id }, "Deleted.")} className="px-2 py-1 rounded-lg bg-red-50 text-red-600 font-bold">
                        Del
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
