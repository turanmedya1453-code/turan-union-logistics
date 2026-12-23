"use client";

import React, { useState } from "react";
import {
  Sliders,
  Plus,
  CheckCircle2,
  Power,
  Wrench,
  Pencil,
  Save,
  X,
  Trash2,
  ShieldAlert,
  Search,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  type FeatureCategory,
  type FeatureControlItem,
} from "@/lib/feature-controls-defaults";

interface Props {
  role: "admin" | "dispatcher";
  controls: FeatureControlItem[];
  postAction: (payload: Record<string, unknown>, successMsg: string) => Promise<Record<string, unknown> | null>;
}

const CATEGORY_LABELS: Record<FeatureCategory, { en: string; tr: string; ru: string }> = {
  navigation: { en: "Navigation & Menus", tr: "Menü & Navigasyon Butonları", ru: "Навигация и меню" },
  hero: { en: "Hero & Truck Animations", tr: "Ana Sayfa & Tır Animasyonları", ru: "Главная и анимации тягачей" },
  services: { en: "Calculators, Tracking & Sales", tr: "Teklif, Takip & Satış Butonları", ru: "Калькулятор, трекинг и продажа" },
  tools: { en: "Modules & AI Assistant", tr: "Modüller & Yapay Zeka Araçları", ru: "Модули и ИИ-ассистент" },
};

export default function AdminFeatureControlsTab({ role, controls, postAction }: Props) {
  const { lang } = useLanguage();
  const { broadcastControls } = useFeatureControls();
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | FeatureCategory>("all");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    label: string;
    category: FeatureCategory;
    description: string;
    routePath: string;
    isEnabled: boolean;
    maintenanceMessage: string;
  } | null>(null);

  const [newForm, setNewForm] = useState({
    controlKey: "",
    label: "",
    category: "tools" as FeatureCategory,
    description: "",
    routePath: "",
    maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
  });

  const t = (en: string, trText: string, ruText: string) =>
    lang === "tr" ? trText : lang === "ru" ? ruText : en;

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
            "Button & Feature Management System can only be modified by an authenticated Super Admin account.",
            "Buton ve Özellik Yönetim Sistemi yalnızca yetkili Super Admin hesabı tarafından kullanılabilir.",
            "Система управления кнопками и функциями доступна только Super Admin."
          )}
        </p>
      </div>
    );
  }

  async function handleToggle(item: FeatureControlItem) {
    const nextState = !item.is_enabled;
    const res = await postAction(
      {
        action: "toggle_feature_control",
        controlKey: item.control_key,
        isEnabled: nextState,
      },
      nextState
        ? t(`${item.label} enabled live.`, `${item.label} açıldı ve anında yayına alındı.`, `${item.label} включён.`)
        : t(
            `${item.label} disabled live with maintenance notice.`,
            `${item.label} kapatıldı — bakım uyarısı anında aktif.`,
            `${item.label} отключён.`
          )
    );
    if (res && Array.isArray(res.featureControls)) {
      broadcastControls(res.featureControls as FeatureControlItem[]);
    }
  }

  function startEdit(item: FeatureControlItem) {
    setEditingKey(item.control_key);
    setEditDraft({
      label: item.label,
      category: item.category,
      description: item.description,
      routePath: item.route_path || "",
      isEnabled: item.is_enabled,
      maintenanceMessage: item.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE,
    });
  }

  async function saveEdit(controlKey: string) {
    if (!editDraft) return;
    const res = await postAction(
      {
        action: "save_feature_control",
        controlKey,
        label: editDraft.label,
        category: editDraft.category,
        description: editDraft.description,
        routePath: editDraft.routePath || null,
        isEnabled: editDraft.isEnabled,
        maintenanceMessage: editDraft.maintenanceMessage,
      },
      t("Button configuration & maintenance message saved.", "Buton ayarları ve bakım mesajı kaydedildi.", "Настройки сохранены.")
    );
    if (res && Array.isArray(res.featureControls)) {
      broadcastControls(res.featureControls as FeatureControlItem[]);
      setEditingKey(null);
      setEditDraft(null);
    }
  }

  async function handleCreateNew(e: React.FormEvent) {
    e.preventDefault();
    const res = await postAction(
      {
        action: "create_feature_control",
        controlKey: newForm.controlKey,
        label: newForm.label,
        category: newForm.category,
        description: newForm.description,
        routePath: newForm.routePath || null,
        maintenanceMessage: newForm.maintenanceMessage || DEFAULT_MAINTENANCE_MESSAGE,
      },
      t("New button/feature control registered cleanly.", "Yeni buton/özellik kontrolü merkezi sisteme eklendi.", "Новый переключатель добавлен.")
    );
    if (res && Array.isArray(res.featureControls)) {
      broadcastControls(res.featureControls as FeatureControlItem[]);
      setNewForm({
        controlKey: "",
        label: "",
        category: "tools",
        description: "",
        routePath: "",
        maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
      });
    }
  }

  async function handleDelete(item: FeatureControlItem) {
    if (!window.confirm(t(`Delete control "${item.control_key}"?`, `"${item.control_key}" kontrolü silinsin mi?`, `Удалить "${item.control_key}"?`))) {
      return;
    }
    const res = await postAction(
      { action: "delete_feature_control", controlKey: item.control_key },
      t("Control removed from registry.", "Kontrol kaydı silindi.", "Контроллер удалён.")
    );
    if (res && Array.isArray(res.featureControls)) {
      broadcastControls(res.featureControls as FeatureControlItem[]);
    }
  }

  const siteMaintCtrl = controls.find((c) => c.control_key === "site_maintenance_mode") || null;
  const regularControls = controls.filter((c) => c.control_key !== "site_maintenance_mode");
  const enabledCount = regularControls.filter((c) => c.is_enabled).length;
  const disabledCount = regularControls.length - enabledCount;

  const filtered = regularControls.filter((c) => {
    if (catFilter !== "all" && c.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        c.label.toLowerCase().includes(q) ||
        c.control_key.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.route_path || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Master Site Maintenance Mode Card */}
      {siteMaintCtrl && (
        <div
          className={`rounded-3xl p-6 border-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            siteMaintCtrl.is_enabled
              ? "bg-amber-50/90 border-amber-400 shadow-md"
              : "enterprise-card border-[#D4E4F7]"
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Wrench className={`w-5 h-5 ${siteMaintCtrl.is_enabled ? "text-amber-600" : "text-[#1769D2]"}`} />
              <h3 className="text-base font-extrabold text-[#102B50]">{siteMaintCtrl.label}</h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  siteMaintCtrl.is_enabled ? "bg-amber-500 text-white" : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {siteMaintCtrl.is_enabled ? "ON (SITE LOCKED)" : "OFF (SITE LIVE)"}
              </span>
            </div>
            <p className="text-xs text-[#202B38]/75">{siteMaintCtrl.description}</p>
            <div className="text-[11px] font-semibold text-[#102B50]">
              {t("Visitor English Notice:", "Ziyaretçiye Gösterilecek İngilizce Mesaj:", "Сообщение:")}{" "}
              <span className="text-[#1769D2]">&ldquo;{siteMaintCtrl.maintenance_message}&rdquo;</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                editingKey === siteMaintCtrl.control_key ? setEditingKey(null) : startEdit(siteMaintCtrl)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]"
            >
              <Pencil className="w-3.5 h-3.5 text-[#1769D2]" />
              {t("Edit Message", "Mesajı Düzenle", "Изменить")}
            </button>
            <button
              type="button"
              onClick={() => void handleToggle(siteMaintCtrl)}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold shadow-sm transition-colors cursor-pointer ${
                siteMaintCtrl.is_enabled
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-[#102B50] hover:bg-amber-600 text-white"
              }`}
            >
              <Power className="w-4 h-4" />
              {siteMaintCtrl.is_enabled ? "OFF (SİTEYİ AÇ)" : "ON (GÜNCELLEME MODU)"}
            </button>
          </div>
        </div>
      )}

      {siteMaintCtrl && editingKey === siteMaintCtrl.control_key && editDraft && (
        <div className="enterprise-card rounded-2xl p-5 space-y-3 border border-[#1769D2]/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#102B50]">
              {t("Edit Visitor Update Screen Notice (English)", "Ziyaretçi Güncelleme Ekranı Mesajını Düzenle", "Изменить сообщение")}
            </span>
            <button type="button" onClick={() => setEditingKey(null)} className="text-xs font-bold text-slate-500">
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            rows={2}
            value={editDraft.maintenanceMessage}
            onChange={(e) => setEditDraft({ ...editDraft, maintenanceMessage: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs bg-white"
          />
          <button
            type="button"
            onClick={() => void saveEdit(siteMaintCtrl.control_key)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1769D2] text-white text-xs font-bold"
          >
            <Save className="w-3.5 h-3.5" />
            {t("Save Notice", "Mesajı Kaydet", "Сохранить")}
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-[#1769D2]">
            {t("Registered Buttons & Features", "Kayıtlı Buton & Özellik", "Всего элементов")}
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{regularControls.length}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-emerald-700">
            {t("Active (ON) Live on Site", "Aktif (AÇIK) — Yayında", "Активны (ON)")}
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{enabledCount}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-amber-700">
            {t("Paused (OFF) Maintenance Mode", "Kapalı (KAPALI) — Bakım Uyarısı", "Отключены (OFF)")}
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{disabledCount}</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="enterprise-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl blue-accent-gradient flex items-center justify-center text-white">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#102B50]">
                {t(
                  "Button & Feature Management System (Live Sync)",
                  "Buton & Özellik Yönetim Merkezi (Anlık Senkronizasyon)",
                  "Центр управления кнопками и функциями (Live)"
                )}
              </h3>
              <p className="text-xs text-[#202B38]/70">
                {t(
                  "Toggle any button ON/OFF independently. Disabled items immediately show the maintenance message across all pages & devices without page reload.",
                  "Her butonu birbirinden bağımsız AÇ/KAPAT yapın. Kapatılan alanlar sayfa yenilemeye gerek kalmadan tüm cihazlarda anında güncelleme uyarısı gösterir.",
                  "Включайте и отключайте кнопки независимо. Изменения вступают в силу мгновенно без перезагрузки страницы."
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#1769D2] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search buttons (Logistics News, Quote, Track...)", "Buton veya özellik ara (Logistics News, Quote, Takip...)", "Поиск кнопки или модуля...")}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as "all" | FeatureCategory)}
            className="px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs font-bold text-[#102B50] bg-white"
          >
            <option value="all">{t("All Categories", "Tüm Kategoriler", "Все категории")}</option>
            {(Object.keys(CATEGORY_LABELS) as FeatureCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {lang === "tr" ? CATEGORY_LABELS[cat].tr : lang === "ru" ? CATEGORY_LABELS[cat].ru : CATEGORY_LABELS[cat].en}
              </option>
            ))}
          </select>
        </div>

        {/* Independent Toggle List */}
        <div className="space-y-3 pt-2">
          {filtered.map((item) => {
            const isEditing = editingKey === item.control_key && editDraft;
            return (
              <div
                key={item.control_key}
                className={`p-4 rounded-2xl border transition-all ${
                  item.is_enabled ? "bg-white border-[#DCE8F5]" : "bg-amber-50/40 border-amber-200"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#102B50]">{item.label}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F4F8FC] border border-[#DCE8F5] font-mono text-[10px] text-[#1769D2]">
                        {item.control_key}
                      </span>
                      {item.route_path && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-[#202B38]/75">
                          {item.route_path}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          item.is_enabled
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                        }`}
                      >
                        {item.is_enabled ? <CheckCircle2 className="w-3 h-3" /> : <Wrench className="w-3 h-3" />}
                        {item.is_enabled ? t("ON · Active", "AÇIK · Aktif", "ВКЛ · Активно") : t("OFF · Maintenance", "KAPALI · Bakımda", "ВЫКЛ · Обслуживание")}
                      </span>
                    </div>

                    <p className="text-xs text-[#202B38]/75">{item.description}</p>
                    <div className="text-[11px] text-amber-900/85 bg-[#F4F8FC] border border-[#E2ECF7] rounded-lg px-2.5 py-1.5 inline-block mt-1">
                      <span className="font-bold text-[#102B50]">{t("Closed Notice:", "Kapalı Uyarı Mesajı:", "Сообщение:")} </span>
                      &ldquo;{item.maintenance_message}&rdquo;
                    </div>
                  </div>

                  {/* Independent ON/OFF Switch & Edit Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.is_enabled}
                      onClick={() => handleToggle(item)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border shadow-xs transition-all ${
                        item.is_enabled
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700"
                          : "bg-amber-600 hover:bg-amber-700 text-white border-amber-700"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {item.is_enabled ? "ON" : "OFF"}
                    </button>

                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingKey(null) : startEdit(item))}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F4F8FC] border border-[#D4E4F7] hover:bg-[#EAF2FB] text-xs font-bold text-[#102B50]"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#1769D2]" />
                      {t("Edit", "Düzenle", "Изменить")}
                    </button>

                    {!item.control_key.startsWith("nav_") && !item.control_key.startsWith("btn_") && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                        title="Delete custom control"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Editor Drawer */}
                {isEditing && editDraft && (
                  <div className="mt-4 pt-4 border-t border-[#E2ECF7] grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F4F8FC]/60 p-4 rounded-2xl">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#102B50] mb-1">
                        {t("Button / Feature Title", "Buton / Özellik Başlığı", "Название")}
                      </label>
                      <input
                        value={editDraft.label}
                        onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#102B50] mb-1">
                        {t("Category", "Kategori", "Категория")}
                      </label>
                      <select
                        value={editDraft.category}
                        onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value as FeatureCategory })}
                        className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white"
                      >
                        {(Object.keys(CATEGORY_LABELS) as FeatureCategory[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {lang === "tr" ? CATEGORY_LABELS[cat].tr : lang === "ru" ? CATEGORY_LABELS[cat].ru : CATEGORY_LABELS[cat].en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#102B50] mb-1">
                        {t("Admin Description", "Açıklama", "Описание")}
                      </label>
                      <input
                        value={editDraft.description}
                        onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#102B50] mb-1">
                        {t("Custom Maintenance Warning Message (Shown when OFF)", "Özel Bakım / Güncelleme Uyarı Mesajı (Kapalıyken Gösterilir)", "Сообщение при отключении")}
                      </label>
                      <input
                        value={editDraft.maintenanceMessage}
                        onChange={(e) => setEditDraft({ ...editDraft, maintenanceMessage: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white font-semibold"
                      />
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKey(null);
                          setEditDraft(null);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-[#CBDDF2] text-xs font-bold text-[#102B50]"
                      >
                        <X className="w-3.5 h-3.5" /> {t("Cancel", "İptal", "Отмена")}
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.control_key)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" /> {t("Save Settings", "Kaydet", "Сохранить")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add New Custom Button / Feature Control */}
      <form onSubmit={handleCreateNew} className="enterprise-card rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-extrabold text-[#102B50] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#1769D2]" />
          {t(
            "Register New Button or Feature Control",
            "Sisteme Yeni Buton / Özellik Kontrolü Ekle",
            "Зарегистрировать новую кнопку / функцию"
          )}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            value={newForm.controlKey}
            onChange={(e) => setNewForm({ ...newForm, controlKey: e.target.value })}
            placeholder="btn_custom_promo"
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs font-mono"
          />
          <input
            required
            value={newForm.label}
            onChange={(e) => setNewForm({ ...newForm, label: e.target.value })}
            placeholder={t("Label (e.g. Live Dispatch Banner)", "Buton / Özellik Adı", "Название")}
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
          />
          <select
            value={newForm.category}
            onChange={(e) => setNewForm({ ...newForm, category: e.target.value as FeatureCategory })}
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs bg-white"
          >
            {(Object.keys(CATEGORY_LABELS) as FeatureCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {lang === "tr" ? CATEGORY_LABELS[cat].tr : lang === "ru" ? CATEGORY_LABELS[cat].ru : CATEGORY_LABELS[cat].en}
              </option>
            ))}
          </select>
          <input
            value={newForm.routePath}
            onChange={(e) => setNewForm({ ...newForm, routePath: e.target.value })}
            placeholder={t("Route path (optional, e.g. /promo)", "Sayfa yolu (opsiyonel)", "Путь (необяз.)")}
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            required
            value={newForm.description}
            onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
            placeholder={t("Description of what this control manages", "Bu butonun kontrol ettiği alanın açıklaması", "Описание")}
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
          />
          <input
            value={newForm.maintenanceMessage}
            onChange={(e) => setNewForm({ ...newForm, maintenanceMessage: e.target.value })}
            placeholder={DEFAULT_MAINTENANCE_MESSAGE}
            className="px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
          />
        </div>
        <button
          type="submit"
          className="btn-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          {t("Add to Central Feature Registry", "Merkezi Sisteme Ekle", "Добавить в реестр")}
        </button>
      </form>
    </div>
  );
}
