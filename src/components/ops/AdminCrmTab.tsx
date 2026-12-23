"use client";

import React, { useMemo, useState } from "react";
import {
  Briefcase,
  Calculator,
  Truck,
  MessageSquare,
  Search,
  RefreshCw,
  Clock,
  Globe,
  Phone,
  Mail,
  Building2,
  Radio,
  ArrowUpRight,
  LayoutGrid,
  List,
  ChevronRight,
  ChevronDown,
  Filter,
  CheckCircle2,
  AlertTriangle,
  X,
  Scale,
  Columns3,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export interface TruckSellRequestRecord {
  id: number;
  seller_name: string;
  seller_email: string;
  seller_phone: string;
  company_name?: string | null;
  make: string;
  model: string;
  year: number;
  mileage: number;
  asking_price_usd: number;
  location: string;
  vin?: string | null;
  engine?: string | null;
  transmission?: string | null;
  fuel_type?: string | null;
  condition_notes: string;
  source_page: string;
  status: string;
  linked_listing_id?: number | null;
  created_at: string;
}

interface AdminCrmTabProps {
  quotes: Array<Record<string, unknown>>;
  inquiries: Array<Record<string, unknown>>;
  applications: Array<Record<string, unknown>>;
  truckSellRequests: TruckSellRequestRecord[];
  lastSyncedAt: string;
  liveAutoSync: boolean;
  onToggleLiveSync: () => void;
  onManualRefresh: () => void;
  onOpenTruckSalesTab: () => void;
  postAction: (payload: Record<string, unknown>, successMsg: string) => Promise<unknown>;
}

type TopicColumnKey = "driver_applications" | "quote_requests" | "truck_listings" | "contact_messages";
type StageColumnKey = "new" | "in_progress" | "qualified" | "closed";

interface CrmBoardCard {
  uid: string;
  recordId: number;
  topic: TopicColumnKey;
  stage: StageColumnKey;
  subTag: string;
  title: string;
  subtitle: string;
  amountUsd: number | null;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  contactCompany: string;
  initials: string;
  message: string;
  sourcePage: string;
  serviceSlug: string;
  createdAtRaw: string;
  status: string;
  statusOptions: string[];
  actionName: "update_application_status" | "update_quote_status" | "update_truck_sell_status" | "update_inquiry_status";
  idParamKey: "applicationId" | "quoteId" | "sellRequestId" | "inquiryId";
  linkedListingId?: number | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatTimestamp(ts: unknown): string {
  const raw = String(ts || "");
  if (!raw) return "—";
  const iso = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapStage(status: string): StageColumnKey {
  const s = status.toLowerCase();
  if (s === "new" || s === "submitted" || s === "draft") return "new";
  if (s === "reviewing" || s === "contacted") return "in_progress";
  if (s === "qualified" || s === "approved" || s === "listed") return "qualified";
  return "closed";
}

function isTruckBuyInquiry(i: Record<string, unknown>): boolean {
  const cat = String(i.crm_category || "");
  if (cat === "truck_buy_inquiry") return true;
  if (cat === "service_inquiry" || cat === "contact_message") return false;
  const src = String(i.source_page || "").toLowerCase();
  return src === "truck-sales" || src.startsWith("trucks-for-sale") || src.startsWith("/trucks-for-sale");
}

export default function AdminCrmTab({
  quotes,
  inquiries,
  applications,
  truckSellRequests,
  lastSyncedAt,
  liveAutoSync,
  onToggleLiveSync,
  onManualRefresh,
  onOpenTruckSalesTab,
  postAction,
}: AdminCrmTabProps) {
  const { lang } = useLanguage();
  const t = (en: string, trText: string, ru: string) =>
    lang === "tr" ? trText : lang === "ru" ? ru : en;

  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [groupBy, setGroupBy] = useState<"topic" | "stage">("topic");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [selectedCardUid, setSelectedCardUid] = useState<string | null>(null);
  const [optimisticStatuses, setOptimisticStatuses] = useState<Record<string, string>>({});
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [crmToast, setCrmToast] = useState<string>("");

  function statusLabel(st: string): string {
    const s = st.toLowerCase();
    const map: Record<string, [string, string, string]> = {
      all: ["All Statuses", "Tüm Durumlar", "Все статусы"],
      "stage:new": ["New / Action Required", "Yeni / İşlem Bekleyen", "Новые"],
      "stage:in_progress": ["In Review / Contacted", "İnceleniyor / Görüşülen", "В работе"],
      "stage:qualified": ["Qualified / Approved", "Onaylandı / Listelendi", "Одобренные"],
      "stage:closed": ["Completed / Archived", "Kapandı / Arşiv", "Завершённые"],
      new: ["New", "Yeni", "Новое"],
      submitted: ["Submitted", "Gönderildi", "Отправлено"],
      draft: ["Draft", "Taslak", "Черновик"],
      reviewing: ["Reviewing", "İnceleniyor", "На рассмотрении"],
      contacted: ["Contacted", "İletişime Geçildi", "Связались"],
      qualified: ["Qualified", "Nitelikli", "Квалифицирован"],
      approved: ["Approved", "Onaylandı", "Одобрено"],
      listed: ["Listed", "Listelendi", "Опубликовано"],
      purchased: ["Purchased", "Satın Alındı", "Куплено"],
      converted: ["Converted", "Dönüştürüldü", "Конвертировано"],
      closed: ["Closed", "Kapandı", "Закрыто"],
      archived: ["Archived", "Arşivlendi", "В архиве"],
    };
    const entry = map[s];
    if (!entry) return st;
    return lang === "tr" ? entry[1] : lang === "ru" ? entry[2] : entry[0];
  }

  async function handleCardStatusChange(card: CrmBoardCard, nextStatus: string) {
    setOptimisticStatuses((prev) => ({ ...prev, [card.uid]: nextStatus }));
    setUpdatingUid(card.uid);
    const res = await postAction(
      {
        action: card.actionName,
        [card.idParamKey]: card.recordId,
        status: nextStatus,
      },
      t(
        `Status updated to "${statusLabel(nextStatus)}".`,
        `Durum "${statusLabel(nextStatus)}" olarak güncellendi.`,
        `Статус обновлён: "${statusLabel(nextStatus)}".`
      )
    );
    setUpdatingUid(null);
    if (res) {
      setCrmToast(
        t(
          `${card.contactName}: status saved (${statusLabel(nextStatus)})`,
          `${card.contactName}: durum "${statusLabel(nextStatus)}" olarak kaydedildi`,
          `${card.contactName}: статус сохранён`
        )
      );
      setOptimisticStatuses((prev) => {
        const next = { ...prev };
        delete next[card.uid];
        return next;
      });
    } else {
      // Revert optimistic change on failure
      setOptimisticStatuses((prev) => {
        const next = { ...prev };
        delete next[card.uid];
        return next;
      });
      setCrmToast(t("Status update failed. Please try again.", "Durum güncellenemedi.", "Ошибка обновления."));
    }
  }

  // Normalize all 4 interaction pipelines into uniform Kanban deal cards
  const allCards = useMemo<CrmBoardCard[]>(() => {
    const cards: CrmBoardCard[] = [];

    for (const a of applications) {
      const name = String(a.full_name || "Applicant");
      const status = String(a.status || "new");
      cards.push({
        uid: `driver:${String(a.id)}`,
        recordId: Number(a.id),
        topic: "driver_applications",
        stage: mapStage(status),
        subTag: String(a.cdl_class || "CDL-A"),
        title: `${name} · ${String(a.cdl_class || "CDL-A")}`,
        subtitle: `${String(a.years_experience || 0)} yrs exp · ${String(a.home_state || "USA")}`,
        amountUsd: null,
        contactName: name,
        contactEmail: String(a.email || ""),
        contactPhone: String(a.phone || ""),
        contactCompany: `State: ${String(a.home_state || "")}`,
        initials: getInitials(name),
        message: String(a.message || t("No additional driver notes.", "Ek şoför notu eklenmedi.", "Доп. заметок нет.")),
        sourcePage: String(a.source_page || "/careers/driver"),
        serviceSlug: "",
        createdAtRaw: String(a.created_at || ""),
        status,
        statusOptions: ["new", "reviewing", "approved", "archived"],
        actionName: "update_application_status",
        idParamKey: "applicationId",
      });
    }

    for (const q of quotes) {
      const name = String(q.contact_name || "Shipper");
      const status = String(q.status || "submitted");
      const cost = Number(q.estimated_cost || 0);
      cards.push({
        uid: `quote:${String(q.id)}`,
        recordId: Number(q.id),
        topic: "quote_requests",
        stage: mapStage(status),
        subTag: String(q.service_tier || "standard").toUpperCase(),
        title: `#${String(q.quote_number)} · ${String(q.origin)} → ${String(q.destination)}`,
        subtitle: `${String(q.contact_company || name)} · ${Number(q.weight_lbs || 0).toLocaleString()} lbs`,
        amountUsd: cost,
        contactName: name,
        contactEmail: String(q.contact_email || ""),
        contactPhone: String(q.contact_phone || ""),
        contactCompany: String(q.contact_company || ""),
        initials: getInitials(name),
        message: `${String(q.equipment_type)} · ${String(q.cargo_type)} · ${String(q.distance_miles)} mi${q.notes ? `\n${String(q.notes)}` : ""}`,
        sourcePage: String(q.source_page || "/quote"),
        serviceSlug: String(q.service_tier || ""),
        createdAtRaw: String(q.created_at || ""),
        status,
        statusOptions: ["submitted", "approved", "converted", "draft"],
        actionName: "update_quote_status",
        idParamKey: "quoteId",
      });
    }

    for (const s of truckSellRequests) {
      const status = String(s.status || "new");
      cards.push({
        uid: `truck_sell:${s.id}`,
        recordId: s.id,
        topic: "truck_listings",
        stage: mapStage(status),
        subTag: t("SELL TRUCK", "TRUCK SATIŞ", "ПРОДАЖА"),
        title: `${s.year} ${s.make} ${s.model}`,
        subtitle: `${s.seller_name} · ${s.mileage.toLocaleString()} mi · ${s.location}`,
        amountUsd: s.asking_price_usd,
        contactName: s.seller_name,
        contactEmail: s.seller_email,
        contactPhone: s.seller_phone,
        contactCompany: s.company_name || "",
        initials: getInitials(s.seller_name),
        message: `${s.vin ? `VIN: ${s.vin}\n` : ""}${s.condition_notes}`,
        sourcePage: s.source_page || "/trucks-for-sale",
        serviceSlug: s.engine || "",
        createdAtRaw: s.created_at,
        status,
        statusOptions: ["new", "reviewing", "listed", "purchased", "archived"],
        actionName: "update_truck_sell_status",
        idParamKey: "sellRequestId",
        linkedListingId: s.linked_listing_id ?? null,
      });
    }

    for (const inq of inquiries) {
      const name = String(inq.name || "Visitor");
      const status = String(inq.status || "new");
      const isBuy = isTruckBuyInquiry(inq);
      const isService = !isBuy && (String(inq.crm_category || "") === "service_inquiry" || Boolean(inq.service_slug));

      cards.push({
        uid: `${isBuy ? "truck_buy" : "inquiry"}:${String(inq.id)}`,
        recordId: Number(inq.id),
        topic: isBuy ? "truck_listings" : "contact_messages",
        stage: mapStage(status),
        subTag: isBuy
          ? t("BUY TRUCK", "TRUCK ALIM", "ПОКУПКА")
          : isService
            ? t("SERVICE", "HİZMET", "УСЛУГА")
            : t("CONTACT", "İLETİŞİM", "КОНТАКТ"),
        title: isBuy
          ? `${name} · ${t("Truck Buyer", "Truck Alım Talebi", "Покупатель")}`
          : `${name}${inq.company ? ` — ${String(inq.company)}` : ""}`,
        subtitle: String(inq.service_slug || inq.source_page || "/contact"),
        amountUsd: null,
        contactName: name,
        contactEmail: String(inq.email || ""),
        contactPhone: String(inq.phone || ""),
        contactCompany: String(inq.company || ""),
        initials: getInitials(name),
        message: String(inq.message || ""),
        sourcePage: String(inq.source_page || "/contact"),
        serviceSlug: String(inq.service_slug || ""),
        createdAtRaw: String(inq.created_at || ""),
        status,
        statusOptions: ["new", "contacted", "qualified", "closed"],
        actionName: "update_inquiry_status",
        idParamKey: "inquiryId",
      });
    }

    // Apply optimistic status overrides + sort newest first across pipeline
    return cards
      .map((card) => {
        const override = optimisticStatuses[card.uid];
        if (!override) return card;
        return { ...card, status: override, stage: mapStage(override) };
      })
      .sort((a, b) => (b.createdAtRaw || "").localeCompare(a.createdAtRaw || ""));
  }, [applications, quotes, truckSellRequests, inquiries, optimisticStatuses, lang]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: allCards.length,
      "stage:new": 0,
      "stage:in_progress": 0,
      "stage:qualified": 0,
      "stage:closed": 0,
    };
    for (const c of allCards) {
      counts[`stage:${c.stage}`] = (counts[`stage:${c.stage}`] || 0) + 1;
      const key = c.status.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [allCards]);

  // Filter by search + status (supports both unified stage filters and exact statuses)
  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCards.filter((c) => {
      if (statusFilter.startsWith("stage:")) {
        if (c.stage !== statusFilter.slice(6)) return false;
      } else if (statusFilter !== "all") {
        if (c.status.toLowerCase() !== statusFilter) return false;
      }
      if (!q) return true;
      return [
        c.title,
        c.subtitle,
        c.contactName,
        c.contactEmail,
        c.contactPhone,
        c.contactCompany,
        c.message,
        c.sourcePage,
        c.serviceSlug,
        c.subTag,
      ].some((f) => f.toLowerCase().includes(q));
    });
  }, [allCards, searchQuery, statusFilter]);

  const totalPipelineUsd = useMemo(
    () => filteredCards.reduce((sum, c) => sum + (c.amountUsd ?? 0), 0),
    [filteredCards]
  );

  const selectedCard = useMemo(
    () => allCards.find((c) => c.uid === selectedCardUid) || null,
    [allCards, selectedCardUid]
  );

  // Define Side-by-Side Kanban Columns
  const columns = useMemo(() => {
    if (groupBy === "topic") {
      return [
        {
          key: "driver_applications",
          title: t("Driver Applications", "Şoför Başvuruları", "Заявки водителей"),
          subtitleTag: "CDL & Fleet Careers",
          borderTop: "border-t-[#1769D2]",
          badgeColor: "bg-[#EAF3FD] text-[#1769D2]",
          icon: Briefcase,
          items: filteredCards.filter((c) => c.topic === "driver_applications"),
        },
        {
          key: "quote_requests",
          title: t("Quote Requests", "Navlun Teklif Talepleri", "Запросы расчёта"),
          subtitleTag: "Freight Rates & Tiers",
          borderTop: "border-t-emerald-500",
          badgeColor: "bg-emerald-50 text-emerald-700",
          icon: Calculator,
          items: filteredCards.filter((c) => c.topic === "quote_requests"),
        },
        {
          key: "truck_listings",
          title: t("Truck Listings (Buy & Sell)", "Truck Alım & Satım", "Тягачи (купля/продажа)"),
          subtitleTag: "Seller & Buyer Leads",
          borderTop: "border-t-amber-500",
          badgeColor: "bg-amber-50 text-amber-800",
          icon: Truck,
          items: filteredCards.filter((c) => c.topic === "truck_listings"),
        },
        {
          key: "contact_messages",
          title: t("Contact & Services", "İletişim & Hizmet Mesajları", "Контакты и услуги"),
          subtitleTag: "Dispatch & Inquiries",
          borderTop: "border-t-[#102B50]",
          badgeColor: "bg-slate-100 text-[#102B50]",
          icon: MessageSquare,
          items: filteredCards.filter((c) => c.topic === "contact_messages"),
        },
      ];
    }

    return [
      {
        key: "new",
        title: t("New / Uncontacted", "Yeni Gelenler", "Новые"),
        subtitleTag: "Action Required",
        borderTop: "border-t-[#1769D2]",
        badgeColor: "bg-[#EAF3FD] text-[#1769D2]",
        icon: Radio,
        items: filteredCards.filter((c) => c.stage === "new"),
      },
      {
        key: "in_progress",
        title: t("Contact Made / Reviewing", "İnceleniyor / Görüşülüyor", "В работе"),
        subtitleTag: "Active Follow-up",
        borderTop: "border-t-amber-500",
        badgeColor: "bg-amber-50 text-amber-800",
        icon: Clock,
        items: filteredCards.filter((c) => c.stage === "in_progress"),
      },
      {
        key: "qualified",
        title: t("Qualified / Approved", "Nitelikli / Onaylananlar", "Одобренные"),
        subtitleTag: "Ready to Dispatch / List",
        borderTop: "border-t-emerald-500",
        badgeColor: "bg-emerald-50 text-emerald-700",
        icon: CheckCircle2,
        items: filteredCards.filter((c) => c.stage === "qualified"),
      },
      {
        key: "closed",
        title: t("Converted / Closed", "Tamamlandı / Arşiv", "Завершённые"),
        subtitleTag: "Won or Archived",
        borderTop: "border-t-slate-500",
        badgeColor: "bg-slate-100 text-slate-700",
        icon: Briefcase,
        items: filteredCards.filter((c) => c.stage === "closed"),
      },
    ];
  }, [groupBy, filteredCards, lang]);

  return (
    <div className="space-y-4">
      {/* PIPEDRIVE-STYLE TOP TOOLBAR */}
      <div className="enterprise-card rounded-2xl p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Left: Board / List Switcher + Live Sync + Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Switcher */}
          <div className="inline-flex rounded-xl border border-[#DCE8F5] bg-[#F4F8FC] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("board")}
              title={t("Kanban Board View", "Kanban Sütun Görünümü", "Канбан-доска")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                viewMode === "board" ? "bg-[#1769D2] text-white shadow-2xs" : "text-[#102B50] hover:bg-white/70"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {t("Board", "Sütunlar", "Доска")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title={t("Compact List View", "Liste Görünümü", "Список")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                viewMode === "list" ? "bg-[#1769D2] text-white shadow-2xs" : "text-[#102B50] hover:bg-white/70"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t("List", "Liste", "Список")}
            </button>
          </div>

          {/* Pipeline Grouping Selector */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D4E4F7] bg-white text-xs font-bold text-[#102B50]">
            <Columns3 className="w-3.5 h-3.5 text-[#1769D2]" />
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as "topic" | "stage")}
              className="bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              <option value="topic">{t("By Topic (4 Columns)", "Konuya Göre (Yan Yana)", "По темам (4 колонки)")}</option>
              <option value="stage">{t("By Pipeline Stage", "Duruma Göre (Pipeline)", "По этапам")}</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#1769D2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Search CRM deals...", "İsim, tel, rota, VIN, konu ara...", "Поиск...")}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-[#D4E4F7] bg-white text-xs w-52 sm:w-60 focus:outline-none focus:border-[#1769D2]"
            />
          </div>

          {/* Interactive Status & Stage Filter Dropdown (Custom Popover immune to browser select glitches) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setStatusMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                statusFilter !== "all"
                  ? "border-[#1769D2] bg-[#EAF3FD] text-[#1769D2]"
                  : "border-[#D4E4F7] bg-white text-[#102B50] hover:bg-[#F4F8FC]"
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>
                {statusLabel(statusFilter)} ({statusCounts[statusFilter] ?? 0})
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${statusMenuOpen ? "rotate-180" : ""}`} />
            </button>

            {statusMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setStatusMenuOpen(false)} />
                <div className="absolute left-0 mt-1.5 w-68 rounded-2xl bg-white border border-[#BFE0FF] shadow-2xl z-40 p-2 space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all");
                      setStatusMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-bold ${
                      statusFilter === "all" ? "bg-[#1769D2] text-white" : "text-[#102B50] hover:bg-[#1769D2]/10"
                    }`}
                  >
                    <span>{statusLabel("all")}</span>
                    <span className="tabular-nums opacity-85">{statusCounts.all ?? 0}</span>
                  </button>

                  <div className="pt-1 pb-0.5 px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#1769D2]">
                    {t("By Workflow Stage", "Ortak Süreç Aşaması", "По этапу")}
                  </div>
                  {["stage:new", "stage:in_progress", "stage:qualified", "stage:closed"].map((st) => {
                    const cnt = statusCounts[st] ?? 0;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st);
                          setStatusMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl font-semibold ${
                          statusFilter === st ? "bg-[#1769D2] text-white font-bold" : "text-[#102B50] hover:bg-[#1769D2]/10"
                        }`}
                      >
                        <span>{statusLabel(st)}</span>
                        <span className="tabular-nums text-[11px] opacity-80">{cnt}</span>
                      </button>
                    );
                  })}

                  <div className="pt-1.5 pb-0.5 px-2 border-t border-[#E2ECF7] text-[10px] font-extrabold uppercase tracking-wider text-[#202B38]/55">
                    {t("Exact Record Status", "Tekil Kayıt Durumu", "Точный статус")}
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {[
                      "new",
                      "submitted",
                      "reviewing",
                      "contacted",
                      "qualified",
                      "approved",
                      "listed",
                      "purchased",
                      "converted",
                      "closed",
                      "archived",
                    ].map((st) => {
                      const cnt = statusCounts[st] ?? 0;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setStatusFilter(st);
                            setStatusMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl ${
                            statusFilter === st
                              ? "bg-[#1769D2] text-white font-bold"
                              : cnt === 0
                                ? "text-[#202B38]/55 hover:bg-[#1769D2]/10"
                                : "text-[#102B50] font-semibold hover:bg-[#1769D2]/10"
                          }`}
                        >
                          <span>{statusLabel(st)}</span>
                          <span className="tabular-nums text-[11px]">{cnt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Total Value Summary + Auto-Sync + Refresh */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-1.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-extrabold text-[#102B50] tabular-nums">
            {totalPipelineUsd > 0 ? `$${totalPipelineUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })} · ` : ""}
            {filteredCards.length} {t("records", "kayıt", "записей")}
          </div>

          <button
            type="button"
            onClick={onToggleLiveSync}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              liveAutoSync
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-slate-100 border-slate-200 text-slate-600"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${liveAutoSync ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
            {liveAutoSync ? t("Live 10s", "Canlı (10sn)", "Онлайн 10с") : t("Paused", "Duraklatıldı", "Пауза")}
            {lastSyncedAt && <span className="opacity-70 font-normal hidden sm:inline">· {lastSyncedAt}</span>}
          </button>

          <button
            type="button"
            onClick={onManualRefresh}
            className="px-3 py-1.5 rounded-xl bg-[#102B50] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#1769D2] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t("Refresh", "Yenile", "Обновить")}
          </button>
        </div>
      </div>

      {/* VIEW 1: SIDE-BY-SIDE KANBAN BOARD (PIPEDRIVE STYLE) */}
      {(crmToast || statusFilter !== "all" || searchQuery.trim() !== "") && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#EAF3FD] border border-[#BFE0FF] text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {crmToast && (
              <span className="font-bold text-emerald-700 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {crmToast}
              </span>
            )}
            {(statusFilter !== "all" || searchQuery.trim() !== "") && (
              <span className="font-semibold text-[#102B50]">
                {t("Active filter:", "Aktif filtre:", "Активный фильтр:")}{" "}
                <strong>{statusFilter !== "all" ? statusLabel(statusFilter) : ""}</strong>
                {searchQuery.trim() ? ` "${searchQuery.trim()}"` : ""} · {filteredCards.length}/{allCards.length}
              </span>
            )}
          </div>
          {(statusFilter !== "all" || searchQuery.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
              }}
              className="px-3 py-1 rounded-lg bg-[#1769D2] text-white font-bold text-[11px] hover:bg-[#102B50] transition-colors"
            >
              {t("Reset Filters", "Filtreyi Sıfırla", "Сбросить")}
            </button>
          )}
        </div>
      )}

      {viewMode === "board" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 items-start">
          {columns.map((col) => {
            const colUsd = col.items.reduce((sum, item) => sum + (item.amountUsd ?? 0), 0);
            const newCount = col.items.filter((i) => i.stage === "new").length;
            const ColIcon = col.icon;

            return (
              <div
                key={col.key}
                className={`rounded-2xl border border-[#DCE8F5] bg-[#F4F8FC] overflow-hidden flex flex-col border-t-4 ${col.borderTop}`}
              >
                {/* Column Header (Value + Count like reference) */}
                <div className="p-3.5 bg-white border-b border-[#E2ECF7] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <ColIcon className="w-4 h-4 text-[#1769D2] shrink-0" />
                      <h3 className="text-sm font-extrabold text-[#102B50] truncate">{col.title}</h3>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-[#202B38]/65 tabular-nums">
                      <Scale className="w-3 h-3 text-[#1769D2]/70 shrink-0" />
                      <span>
                        {colUsd > 0 ? `$${colUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })} · ` : ""}
                        {col.items.length} {t("leads", "kayıt", "зап.")}
                      </span>
                    </div>
                  </div>

                  {newCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-extrabold shrink-0">
                      {newCount} {t("NEW", "YENİ", "НОВ.")}
                    </span>
                  ) : (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${col.badgeColor}`}>
                      {col.items.length}
                    </span>
                  )}
                </div>

                {/* Vertical Stack of Compact CRM Deal Cards */}
                <div className="p-2.5 space-y-2.5 max-h-[680px] overflow-y-auto">
                  {col.items.length === 0 ? (
                    <div className="py-10 px-3 text-center rounded-xl border border-dashed border-[#CBDDF2] bg-white/60 text-xs text-[#202B38]/55">
                      {t("No records in this column yet.", "Bu sütunda henüz kayıt yok.", "В этой колонке пока пусто.")}
                    </div>
                  ) : (
                    col.items.map((card) => {
                      const isWon =
                        card.status === "approved" ||
                        card.status === "converted" ||
                        card.status === "listed" ||
                        card.status === "purchased";
                      const isUrgent = card.stage === "new";
                      const isSelected = selectedCardUid === card.uid;

                      return (
                        <div
                          key={card.uid}
                          onClick={() => setSelectedCardUid(isSelected ? null : card.uid)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedCardUid(isSelected ? null : card.uid);
                            }
                          }}
                          className={`group rounded-xl p-3 border text-left transition-all cursor-pointer shadow-2xs hover:shadow-md ${
                            isSelected
                              ? "ring-2 ring-[#1769D2] bg-white border-[#1769D2]"
                              : isWon
                                ? "bg-emerald-50/75 border-emerald-200 hover:border-emerald-400"
                                : isUrgent && card.subTag.includes("SELL")
                                  ? "bg-amber-50/60 border-amber-200 hover:border-amber-400"
                                  : "bg-white border-[#DCE8F5] hover:border-[#1769D2]/60"
                          }`}
                        >
                          {/* Top Mini Pipedrive Status Strips + Category Tag */}
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1">
                              <span
                                className={`h-1.5 w-6 rounded-full ${
                                  isWon ? "bg-emerald-500" : isUrgent ? "bg-[#1769D2]" : "bg-amber-400"
                                }`}
                              />
                              <span
                                className={`h-1.5 w-4 rounded-full ${
                                  card.contactPhone ? "bg-emerald-400" : "bg-slate-300"
                                }`}
                              />
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-[#F4F8FC] border border-[#DCE8F5] text-[9px] font-extrabold uppercase text-[#1769D2]">
                                {card.subTag}
                              </span>
                            </div>

                            {isWon && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold">
                                {card.status.toUpperCase()}
                              </span>
                            )}
                          </div>

                          {/* Card Main Row + Circular Action Chevron */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#102B50] leading-snug line-clamp-2 group-hover:text-[#1769D2] transition-colors">
                                {card.title}
                              </div>
                              <div className="text-[11px] text-[#202B38]/65 truncate mt-0.5">
                                {card.subtitle}
                              </div>
                            </div>

                            <span
                              aria-label="Inspect record"
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                isWon
                                  ? "bg-emerald-600 text-white"
                                  : isUrgent
                                    ? "bg-[#EAF3FD] text-[#1769D2] group-hover:bg-[#1769D2] group-hover:text-white"
                                    : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {isUrgent && card.subTag.includes("SELL") ? (
                                <AlertTriangle className="w-3 h-3" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </span>
                          </div>

                          {/* Card Bottom Footer: Avatar + Price/Phone + Source/Time */}
                          <div className="mt-2.5 pt-2 border-t border-[#F0F5FB] flex items-center justify-between gap-2 text-[10px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-5 h-5 rounded-full bg-[#102B50] text-white font-extrabold text-[9px] flex items-center justify-center shrink-0">
                                {card.initials}
                              </span>
                              {card.amountUsd !== null ? (
                                <span className="font-extrabold text-[#102B50] tabular-nums">
                                  ${card.amountUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                </span>
                              ) : (
                                <span className="font-semibold text-[#202B38]/75 truncate">
                                  {card.contactPhone || card.contactEmail}
                                </span>
                              )}
                            </div>

                            <select
                              value={card.status}
                              disabled={updatingUid === card.uid}
                              onMouseDown={(e) => e.stopPropagation()}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                e.stopPropagation();
                                void handleCardStatusChange(card, e.target.value);
                              }}
                              className="px-1.5 py-0.5 rounded-md border border-[#D4E4F7] bg-[#F8FBFF] text-[10px] font-bold text-[#102B50] cursor-pointer disabled:opacity-50"
                            >
                              {card.statusOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {statusLabel(opt)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[9px] text-[#202B38]/55">
                            <span className="truncate max-w-[130px] font-medium">{card.sourcePage}</span>
                            <span className="shrink-0 tabular-nums">{formatTimestamp(card.createdAtRaw)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: COMPACT ENTERPRISE LIST VIEW */}
      {viewMode === "list" && (
        <div className="enterprise-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F8FC] border-b border-[#E2ECF7] text-[11px] uppercase text-[#102B50] font-extrabold">
                <tr>
                  <th className="py-3 px-4">{t("Category", "Konu", "Тема")}</th>
                  <th className="py-3 px-4">{t("Customer / Subject", "Müşteri / Kayıt", "Клиент")}</th>
                  <th className="py-3 px-4">{t("Contact", "İletişim", "Контакт")}</th>
                  <th className="py-3 px-4">{t("Source Page", "Kaynak Sayfa", "Источник")}</th>
                  <th className="py-3 px-4">{t("Date & Time", "Tarih / Saat", "Время")}</th>
                  <th className="py-3 px-4">{t("Status", "Durum", "Статус")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECF7]">
                {filteredCards.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#202B38]/60">
                      {t("No matching CRM records found.", "Eşleşen CRM kaydı yok.", "Нет записей.")}
                    </td>
                  </tr>
                ) : (
                  filteredCards.map((card) => (
                    <tr
                      key={card.uid}
                      onClick={() => setSelectedCardUid(card.uid)}
                      className="hover:bg-[#F8FBFF] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF3FD] text-[#1769D2] text-[10px] font-extrabold">
                          {card.subTag}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-[#102B50]">{card.title}</div>
                        <div className="text-[11px] text-[#202B38]/65 line-clamp-1">{card.subtitle}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-[#102B50]">{card.contactEmail}</div>
                        {card.contactPhone && <div className="text-[11px] text-[#202B38]/70">{card.contactPhone}</div>}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <code className="px-2 py-0.5 rounded bg-[#F4F8FC] border border-[#DCE8F5] text-[11px] font-bold text-[#102B50]">
                          {card.sourcePage}
                        </code>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#202B38]/70 tabular-nums">
                        {formatTimestamp(card.createdAtRaw)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={card.status}
                          disabled={updatingUid === card.uid}
                          onMouseDown={(e) => e.stopPropagation()}
                          onChange={(e) => void handleCardStatusChange(card, e.target.value)}
                          className="px-2.5 py-1 rounded-lg border border-[#D4E4F7] bg-white font-bold text-[#102B50] disabled:opacity-50"
                        >
                          {card.statusOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {statusLabel(opt)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SELECTED CARD INSPECTOR POPOVER MODAL (Like Pipedrive Activity Popover) */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 bg-[#071429]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedCardUid(null)}
        >
          <div
            className="enterprise-card rounded-3xl max-w-xl w-full bg-white p-6 space-y-4 shadow-2xl border border-[#BFE0FF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2ECF7] pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3FD] text-[#1769D2] text-[10px] font-extrabold uppercase">
                    {selectedCard.subTag}
                  </span>
                  <span className="text-[11px] font-semibold text-[#202B38]/65 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatTimestamp(selectedCard.createdAtRaw)}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-[#102B50] mt-1.5">{selectedCard.title}</h3>
                <div className="text-xs font-semibold text-[#1769D2]">{selectedCard.subtitle}</div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCardUid(null)}
                aria-label="Close details"
                className="p-2 rounded-xl bg-[#F4F8FC] text-[#102B50] hover:bg-[#EAF2FB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Contact Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5]">
                <div className="text-[10px] font-bold uppercase text-[#202B38]/55">
                  {t("Contact Person", "Müşteri Adı", "Контакт")}
                </div>
                <div className="font-extrabold text-[#102B50] mt-0.5">{selectedCard.contactName}</div>
                {selectedCard.contactCompany && (
                  <div className="inline-flex items-center gap-1 text-[11px] text-[#202B38]/75 mt-0.5">
                    <Building2 className="w-3 h-3 text-[#1769D2]" /> {selectedCard.contactCompany}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-1">
                <a href={`mailto:${selectedCard.contactEmail}`} className="flex items-center gap-1.5 font-bold text-[#1769D2] hover:underline truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0" /> {selectedCard.contactEmail}
                </a>
                {selectedCard.contactPhone && (
                  <a href={`tel:${selectedCard.contactPhone}`} className="flex items-center gap-1.5 font-bold text-[#102B50] hover:text-[#1769D2]">
                    <Phone className="w-3.5 h-3.5 text-[#1769D2] shrink-0" /> {selectedCard.contactPhone}
                  </a>
                )}
              </div>
            </div>

            {/* Message / Submission Details */}
            <div className="p-4 rounded-2xl bg-[#F9FCFF] border border-[#E2ECF7] text-xs text-[#202B38]/90 whitespace-pre-line leading-relaxed max-h-56 overflow-y-auto">
              {selectedCard.message}
            </div>

            {/* Source Metadata & Status Control Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2ECF7] text-xs">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#202B38]/70">
                <Globe className="w-3.5 h-3.5 text-[#1769D2]" />
                {t("Source Page:", "Kaynak Sayfa:", "Источник:")}
                <code className="px-2 py-0.5 rounded bg-[#F4F8FC] border border-[#DCE8F5] font-bold text-[#102B50]">
                  {selectedCard.sourcePage}
                </code>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedCard.linkedListingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCardUid(null);
                      onOpenTruckSalesTab();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold hover:bg-amber-200"
                  >
                    Pending Listing #{selectedCard.linkedListingId}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedCard.statusOptions.map((opt) => {
                    const active = selectedCard.status === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={updatingUid === selectedCard.uid}
                        onClick={() => void handleCardStatusChange(selectedCard, opt)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? "bg-[#1769D2] text-white border-[#1769D2] shadow-xs"
                            : "bg-white text-[#102B50] border-[#D4E4F7] hover:bg-[#EAF3FD]"
                        }`}
                      >
                        {statusLabel(opt)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
