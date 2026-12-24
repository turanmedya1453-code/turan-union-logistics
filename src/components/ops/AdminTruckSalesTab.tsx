"use client";

import React, { useState } from "react";
import {
  Truck,
  Plus,
  Upload,
  Star,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  ArrowUp,
  X,
  ExternalLink,
  CheckCircle2,
  ImagePlus,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { TruckListing, TruckListingStatus } from "@/lib/truck-listings";

interface AdminTruckSalesTabProps {
  adminToken: string;
  listings: TruckListing[];
  postAction: (payload: Record<string, unknown>, successMsg: string) => Promise<unknown>;
}

interface TruckFormState {
  editingId: number | null;
  title: string;
  make: string;
  model: string;
  year: number;
  mileage: number;
  engine: string;
  transmission: string;
  fuelType: string;
  location: string;
  priceUsd: number;
  vin: string;
  sleeperType: string;
  axleConfig: string;
  horsepower: string;
  exteriorColor: string;
  description: string;
  photos: string[];
  status: TruckListingStatus;
  featured: boolean;
  published: boolean;
  sellerName: string;
  sellerPhone: string;
  sellerEmail: string;
}

const EMPTY_FORM: TruckFormState = {
  editingId: null,
  title: "",
  make: "",
  model: "",
  year: 2024,
  mileage: 185000,
  engine: "Detroit DD15 14.8L",
  transmission: "Detroit DT12 12-Speed Automated",
  fuelType: "Diesel",
  location: "Arlington, VA",
  priceUsd: 118500,
  vin: "",
  sleeperType: "72\" Raised Roof Sleeper",
  axleConfig: "6x4 Tandem",
  horsepower: "505",
  exteriorColor: "Glacier White",
  description: "",
  photos: [],
  status: "active",
  featured: false,
  published: true,
  sellerName: "Turan Union Fleet Sales Desk",
  sellerPhone: "+1 (571) 622-6216",
  sellerEmail: "Turanunion.logisticsinc@gmail.com",
};

const FLEET_PHOTO_PRESETS = [
  { label: "Class-8 Highway Tractor", path: "/images/hero-semi-truck.jpg" },
  { label: "Fleet Yard Tractor", path: "/images/fleet-terminal.jpg" },
  { label: "Reefer Combo Unit", path: "/images/reefer-cold-chain.jpg" },
  { label: "US Interstate Hauler", path: "/images/cross-border-corridor.jpg" },
];

export default function AdminTruckSalesTab({ adminToken, listings, postAction }: AdminTruckSalesTabProps) {
  const { lang } = useLanguage();
  const [form, setForm] = useState<TruckFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | TruckListingStatus>("all");

  const t = (en: string, trText: string, ruText: string) =>
    lang === "tr" ? trText : lang === "ru" ? ruText : en;

  function loadForEdit(item: TruckListing) {
    setForm({
      editingId: item.id,
      title: item.title,
      make: item.make,
      model: item.model,
      year: item.year,
      mileage: item.mileage,
      engine: item.engine,
      transmission: item.transmission,
      fuelType: item.fuel_type,
      location: item.location,
      priceUsd: item.price_usd,
      vin: item.vin || "",
      sleeperType: item.sleeper_type || "",
      axleConfig: item.axle_config || "",
      horsepower: item.horsepower ? String(item.horsepower) : "",
      exteriorColor: item.exterior_color || "",
      description: item.description,
      photos: item.photos,
      status: item.status,
      featured: item.featured,
      published: item.published,
      sellerName: item.seller_name,
      sellerPhone: item.seller_phone,
      sellerEmail: item.seller_email,
    });
    setUploadError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setUploadError("");
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      Array.from(fileList).forEach((f) => fd.append("files", f));

      const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/uploads`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { error?: string; files?: string[] };
      if (!res.ok || !json.files) {
        setUploadError(json.error || t("Upload failed.", "Fotoğraf yükleme başarısız.", "Ошибка загрузки фото."));
      } else {
        setForm((prev) => ({
          ...prev,
          photos: Array.from(new Set([...prev.photos, ...json.files!])).slice(0, 12),
        }));
      }
    } catch {
      setUploadError(t("Network error during upload.", "Yükleme sırasında ağ hatası.", "Ошибка сети при загрузке."));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function addPresetPhoto(url: string) {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.includes(url) ? prev.photos : [...prev.photos, url].slice(0, 12),
    }));
  }

  function removePhoto(idx: number) {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== idx),
    }));
  }

  function makeCoverPhoto(idx: number) {
    if (idx === 0) return;
    setForm((prev) => {
      const next = [...prev.photos];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return { ...prev, photos: next };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const hpNum = form.horsepower.trim() ? Number(form.horsepower) : undefined;
    const payload = {
      action: form.editingId ? "update_truck_listing" : "create_truck_listing",
      ...(form.editingId ? { listingId: form.editingId } : {}),
      title: form.title.trim() || `${form.year} ${form.make.trim()} ${form.model.trim()}`,
      make: form.make.trim(),
      model: form.model.trim(),
      year: Number(form.year),
      mileage: Number(form.mileage),
      engine: form.engine.trim(),
      transmission: form.transmission.trim(),
      fuelType: form.fuelType.trim(),
      location: form.location.trim(),
      priceUsd: Number(form.priceUsd),
      vin: form.vin.trim() || undefined,
      sleeperType: form.sleeperType.trim() || undefined,
      axleConfig: form.axleConfig.trim() || undefined,
      horsepower: hpNum && Number.isFinite(hpNum) ? hpNum : undefined,
      exteriorColor: form.exteriorColor.trim() || undefined,
      description: form.description.trim(),
      photos: form.photos,
      status: form.status,
      featured: form.featured,
      published: form.published,
      sellerName: form.sellerName.trim() || undefined,
      sellerPhone: form.sellerPhone.trim() || undefined,
      sellerEmail: form.sellerEmail.trim() || undefined,
    };

    const result = await postAction(
      payload,
      form.editingId
        ? t("Truck listing updated and synced to website.", "Truck ilanı güncellendi ve siteye yansıtıldı.", "Объявление обновлено и опубликовано.")
        : t("New truck listing published to website database.", "Yeni truck ilanı veritabanına kaydedildi.", "Новое объявление сохранено в базе данных.")
    );
    setSaving(false);
    if (result) {
      resetForm();
    }
  }

  const filtered = listings.filter((item) => {
    if (filterStatus !== "all" && item.status !== filterStatus) return false;
    if (filterText.trim()) {
      const q = filterText.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.make.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.vin || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = listings.filter((l) => l.status === "active" && l.published).length;
  const featuredCount = listings.filter((l) => l.featured).length;
  const soldCount = listings.filter((l) => l.status === "sold").length;

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-[#1769D2]">
            {t("Total Inventory Listings", "Toplam Truck İlanı", "Всего объявлений")}
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{listings.length}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-emerald-700">
            {t("Published & Active", "Yayında & Aktif", "Активных на сайте")}
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{activeCount}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-amber-600">
            {t("Featured Spotlights", "Öne Çıkan İlan", "Рекомендуемые")}
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{featuredCount}</div>
        </div>
        <div className="enterprise-card rounded-2xl p-4">
          <div className="text-[10px] font-bold uppercase text-slate-600">
            {t("Sold Units", "Satılan Araç", "Продано")}
          </div>
          <div className="text-2xl font-extrabold text-[#102B50] mt-1">{soldCount}</div>
        </div>
      </div>

      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="enterprise-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2ECF7] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl blue-accent-gradient flex items-center justify-center text-white">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#102B50]">
                {form.editingId
                  ? t(`Edit Truck Listing #${form.editingId}`, `İlanı Düzenle #${form.editingId}`, `Редактировать тягач #${form.editingId}`)
                  : t("Truck Sales Listing Studio (+ Create New Listing)", "Truck İlan Yönetimi (+ Yeni Satılık Truck Ekle)", "Управление объявлениями (+ Добавить тягач)")}
              </h3>
              <p className="text-xs text-[#202B38]/70">
                {t(
                  "All changes are stored directly in SQLite and immediately update Trucks for Sale.",
                  "Tüm değişiklikler doğrudan veritabanına kaydedilir ve Satılık Trucklar sayfasında anında güncellenir.",
                  "Все изменения сохраняются в базе данных и сразу обновляются на сайте."
                )}
              </p>
            </div>
          </div>

          {form.editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#102B50]"
            >
              <X className="w-3.5 h-3.5" /> {t("Cancel Edit / New Listing", "Düzenlemeyi İptal Et", "Отменить")}
            </button>
          )}
        </div>

        {/* Core Truck Attributes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Make *", "Marka *", "Марка *")}
            </label>
            <input
              required
              value={form.make}
              onChange={(e) => setForm({ ...form, make: e.target.value })}
              placeholder="Freightliner, Kenworth, Volvo, Peterbilt..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Model *", "Model *", "Модель *")}
            </label>
            <input
              required
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="Cascadia 126, T680, VNL 860, 579..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Production Year *", "Üretim Yılı *", "Год выпуска *")}
            </label>
            <input
              required
              type="number"
              min={1985}
              max={2030}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Price (USD) *", "Fiyat ($ USD) *", "Цена ($ USD) *")}
            </label>
            <input
              required
              type="number"
              min={0}
              step={100}
              value={form.priceUsd}
              onChange={(e) => setForm({ ...form, priceUsd: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs font-bold text-[#102B50]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Mileage *", "Kilometre / Mil *", "Пробег *")}
            </label>
            <input
              required
              type="number"
              min={0}
              value={form.mileage}
              onChange={(e) => setForm({ ...form, mileage: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Engine *", "Motor *", "Двигатель *")}
            </label>
            <input
              required
              value={form.engine}
              onChange={(e) => setForm({ ...form, engine: e.target.value })}
              placeholder="Detroit DD15 / Cummins X15"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Transmission *", "Vites *", "Коробка передач *")}
            </label>
            <input
              required
              value={form.transmission}
              onChange={(e) => setForm({ ...form, transmission: e.target.value })}
              placeholder="DT12 12-Speed Automated / Fuller 13-Speed"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Fuel Type *", "Yakıt Türü *", "Тип топлива *")}
            </label>
            <select
              value={form.fuelType}
              onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs bg-white"
            >
              <option value="Diesel">Diesel</option>
              <option value="CNG">CNG</option>
              <option value="Hybrid Diesel">Hybrid Diesel</option>
              <option value="Electric">Electric</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Location *", "Konum *", "Местоположение *")}
            </label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Chicago, IL / Dallas, TX"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Listing Title (Optional)", "İlan Başlığı (Opsiyonel)", "Заголовок (необяз.)")}
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Auto-generated if left blank"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">VIN</label>
            <input
              value={form.vin}
              onChange={(e) => setForm({ ...form, vin: e.target.value })}
              placeholder="3AKJHHDR8..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Horsepower (HP)", "Beygir Gücü (HP)", "Мощность (л.с.)")}
            </label>
            <input
              type="number"
              value={form.horsepower}
              onChange={(e) => setForm({ ...form, horsepower: e.target.value })}
              placeholder="505"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Sleeper Type", "Kabin / Yatak Tipi", "Тип спальника")}
            </label>
            <input
              value={form.sleeperType}
              onChange={(e) => setForm({ ...form, sleeperType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Axle Configuration", "Aks Düzeni", "Колёсная формула")}
            </label>
            <input
              value={form.axleConfig}
              onChange={(e) => setForm({ ...form, axleConfig: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Exterior Color", "Dış Renk", "Цвет кузова")}
            </label>
            <input
              value={form.exteriorColor}
              onChange={(e) => setForm({ ...form, exteriorColor: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Listing Status", "İlan Durumu", "Статус объявления")}
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TruckListingStatus })}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4E4F7] text-xs font-bold bg-white"
            >
              <option value="active">{t("Active (Aktif)", "Aktif", "В наличии")}</option>
              <option value="pending">{t("Pending (Beklemede)", "Beklemede", "В резерве")}</option>
              <option value="sold">{t("Sold (Satıldı)", "Satıldı", "Продано")}</option>
            </select>
          </div>
        </div>

        {/* Seller Contact & Visibility Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#F0F5FB]">
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Seller / Desk Name", "Satıcı / Birim Adı", "Продавец / Отдел")}
            </label>
            <input
              value={form.sellerName}
              onChange={(e) => setForm({ ...form, sellerName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Seller Phone", "Satıcı Telefonu", "Телефон продавца")}
            </label>
            <input
              value={form.sellerPhone}
              onChange={(e) => setForm({ ...form, sellerPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
              {t("Seller Email", "Satıcı E-postası", "Email продавца")}
            </label>
            <input
              type="email"
              value={form.sellerEmail}
              onChange={(e) => setForm({ ...form, sellerEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-[11px] font-bold text-[#102B50] uppercase mb-1">
            {t("Detailed Vehicle Description *", "Detaylı Araç Açıklaması *", "Подробное описание *")}
          </label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={t(
              "Maintenance history, DOT inspection status, tire tread depth, APU/inverter equipment, warranty notes...",
              "Bakım geçmişi, DOT muayene durumu, lastik ömrü, APU/invertör ekipmanları, garanti notları...",
              "История обслуживания, состояние резины, APU, условия осмотра и покупки..."
            )}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E4F7] text-xs leading-relaxed"
          />
        </div>

        {/* Multi-Photo Upload & Gallery Manager */}
        <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-[#102B50] flex items-center gap-1.5">
                <ImagePlus className="w-4 h-4 text-[#1769D2]" />
                {t("Truck Photo Gallery (First image = Cover Photo)", "Truck Fotoğraf Galerisi (İlk görsel = Kapak Fotoğrafı)", "Фотогалерея тягача (Первое фото = Обложка)")}
              </div>
              <div className="text-[11px] text-[#202B38]/65">
                {t("Upload verified JPEG, PNG or WebP images (up to 5MB each) or select fleet gallery assets.", "JPEG, PNG veya WebP yükleyin (maks. 5MB) ya da hazır filo görsellerinden ekleyin.", "Загрузите JPEG, PNG или WebP (до 5 МБ) или выберите из галереи.")}
              </div>
            </div>

            <label className="btn-shimmer cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-xs font-bold shadow-xs">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? t("Uploading...", "Yükleniyor...", "Загрузка...") : t("Upload Truck Photos", "Fotoğraf Yükle", "Загрузить фото")}
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {uploadError && (
            <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {uploadError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[#102B50]">
              {t("Quick Fleet Library:", "Hızlı Filo Görselleri:", "Быстрые фото автопарка:")}
            </span>
            {FLEET_PHOTO_PRESETS.map((p) => (
              <button
                key={p.path}
                type="button"
                onClick={() => addPresetPhoto(p.path)}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#CBDDF2] hover:border-[#1769D2] text-[11px] font-semibold text-[#102B50]"
              >
                + {p.label}
              </button>
            ))}
          </div>

          {form.photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-2">
              {form.photos.map((photo, idx) => (
                <div key={`${photo}-${idx}`} className="relative rounded-xl overflow-hidden border border-[#CBDDF2] bg-white shadow-xs group">
                  <img src={photo} alt={`Truck preview ${idx + 1}`} className="w-full h-24 object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#1769D2] text-white text-[9px] font-bold">
                      {t("Cover", "Kapak", "Обложка")}
                    </span>
                  )}
                  <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-[#E2ECF7]">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => makeCoverPhoto(idx)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1769D2] hover:underline"
                      >
                        <ArrowUp className="w-3 h-3" /> {t("Set Cover", "Kapak Yap", "Обложка")}
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> #1
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="text-red-600 hover:text-red-800 p-0.5"
                      title="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Toggles + Submit */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#102B50] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="w-4 h-4 accent-[#1769D2]"
              />
              <Star className="w-4 h-4 text-amber-500" />
              {t("Featured Listing (Öne Çıkan İlan)", "Öne Çıkan İlan Olarak İşaretle", "Рекомендуемое объявление")}
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#102B50] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <Eye className="w-4 h-4 text-emerald-600" />
              {t("Published Live on Website", "Web Sitesinde Yayında", "Опубликовано на сайте")}
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-md disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving
              ? t("Saving...", "Kaydediliyor...", "Сохранение...")
              : form.editingId
                ? t("Save Listing Changes", "Değişiklikleri Kaydet", "Сохранить изменения")
                : t("Publish Truck Listing", "Truck İlanını Yayınla", "Опубликовать объявление")}
          </button>
        </div>
      </form>

      {/* Inventory Management List */}
      <div className="enterprise-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-[#102B50]">
            {t("Managed Truck Inventory Listings", "Kayıtlı Truck İlanları Yönetimi", "Список объявлений автопарка")} ({filtered.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={t("Search inventory...", "İlanlarda ara...", "Поиск...")}
              className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "all" | TruckListingStatus)}
              className="px-3 py-2 rounded-xl border border-[#D4E4F7] text-xs bg-white font-semibold"
            >
              <option value="all">{t("All Statuses", "Tüm Durumlar", "Все статусы")}</option>
              <option value="active">{t("Active", "Aktif", "В наличии")}</option>
              <option value="pending">{t("Pending", "Beklemede", "В резерве")}</option>
              <option value="sold">{t("Sold", "Satıldı", "Продано")}</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs text-[#202B38]/70">
            {t(
              "No truck listings found in the database yet. Use the form above to add and publish your first truck.",
              "Veritabanında henüz truck ilanı bulunmuyor. İlk ilanı eklemek için yukarıdaki formu kullanın.",
              "В базе данных пока нет объявлений. Используйте форму выше для добавления."
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                  item.published ? "bg-white border-[#DCE8F5]" : "bg-slate-50 border-slate-200 opacity-85"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-28 h-20 rounded-xl overflow-hidden bg-[#F4F8FC] border border-[#DCE8F5] shrink-0">
                    {item.photos[0] ? (
                      <img src={item.photos[0]} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#1769D2]/40">
                        <Truck className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#102B50]">{item.title}</span>
                      {item.created_by === "visitor_submission" && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold">
                          {t("Seller Submission", "Satıcı Başvurusu", "От продавца")} · {item.seller_name} ({item.seller_phone})
                        </span>
                      )}
                      {item.featured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {t("Featured", "Öne Çıkan", "Топ")}
                        </span>
                      )}
                      {!item.published && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                          {t("Unpublished", "Yayından Kaldırıldı", "Снято с публикации")}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-[#1769D2] mt-0.5">
                      ${item.price_usd.toLocaleString()} · {item.mileage.toLocaleString()} mi · {item.location}
                    </div>
                    <div className="text-[11px] text-[#202B38]/70 mt-1">
                      {item.engine} · {item.transmission} · {item.fuel_type} · {item.photos.length}{" "}
                      {t("photos", "fotoğraf", "фото")}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      postAction(
                        { action: "update_truck_listing_meta", listingId: item.id, status: e.target.value },
                        t("Listing status updated.", "İlan durumu güncellendi.", "Статус обновлён.")
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                      item.status === "active"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : item.status === "pending"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    <option value="active">{t("Active", "Aktif", "В наличии")}</option>
                    <option value="pending">{t("Pending", "Beklemede", "В резерве")}</option>
                    <option value="sold">{t("Sold", "Satıldı", "Satıldı / Продано")}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      postAction(
                        { action: "update_truck_listing_meta", listingId: item.id, featured: !item.featured },
                        t("Featured spotlight updated.", "Öne çıkan durumu güncellendi.", "Статус топ-объявления обновлён.")
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                      item.featured
                        ? "bg-amber-50 border-amber-300 text-amber-700"
                        : "bg-white border-[#D4E4F7] text-[#102B50]"
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${item.featured ? "fill-amber-500 text-amber-500" : ""}`} />
                    {item.featured ? t("Featured", "Öne Çıkan", "Топ") : t("Feature", "Öne Çıkar", "В топ")}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      postAction(
                        { action: "update_truck_listing_meta", listingId: item.id, published: !item.published },
                        item.published
                          ? t("Listing unpublished from public website.", "İlan yayından kaldırıldı.", "Объявление скрыто с сайта.")
                          : t("Listing published to public website.", "İlan yayına alındı.", "Объявление опубликовано.")
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50] hover:bg-[#F4F8FC]"
                  >
                    {item.published ? <EyeOff className="w-3.5 h-3.5 text-slate-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600" />}
                    {item.published ? t("Unpublish", "Yayından Kaldır", "Снять") : t("Publish", "Yayınla", "Опубликовать")}
                  </button>

                  <button
                    type="button"
                    onClick={() => loadForEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EAF3FD] border border-[#BFE0FF] text-xs font-bold text-[#1769D2]"
                  >
                    <Pencil className="w-3.5 h-3.5" /> {t("Edit", "Düzenle", "Изменить")}
                  </button>

                  {item.published && (
                    <a
                      href={`/trucks-for-sale/${item.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#D4E4F7] text-xs font-bold text-[#102B50]"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#1769D2]" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t(`Delete "${item.title}" permanently?`, `"${item.title}" ilanı kalıcı olarak silinsin mi?`, `Удалить "${item.title}" навсегда?`))) {
                        postAction(
                          { action: "delete_truck_listing", listingId: item.id },
                          t("Truck listing deleted.", "Truck ilanı silindi.", "Объявление удалено.")
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t("Delete", "Sil", "Удалить")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
