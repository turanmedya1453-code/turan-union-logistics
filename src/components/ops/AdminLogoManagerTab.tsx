"use client";

import React, { useEffect, useState } from "react";
import {
  ImagePlus,
  Upload,
  Save,
  RotateCcw,
  CheckCircle2,
  Trash2,
  Sparkles,
  Truck,
  Copy,
  Layers,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  DEFAULT_BRAND_ASSETS,
  DEFAULT_BRAND_LOGO,
  DEFAULT_SITE_CONFIG,
  mergeSiteConfig,
  type BrandAssetsConfig,
  type SiteConfigType,
} from "@/lib/seed-defaults";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

interface UploadedBrandFile {
  filename: string;
  url: string;
  sizeBytes: number;
  updatedAt: string;
  builtIn: false;
}

interface BuiltInAssetItem {
  label: string;
  url: string;
  builtIn: true;
}

interface AdminLogoManagerTabProps {
  adminToken: string;
  siteConfig: SiteConfigType;
  services: Array<Record<string, unknown>>;
  postAction: (payload: Record<string, unknown>, msg: string) => Promise<unknown>;
}

type LogoSlotKey =
  | "navbarLogoUrl"
  | "footerLogoUrl"
  | "introLogoUrl"
  | "maintenanceLogoUrl"
  | "corridorTruckLogoUrl"
  | "adminPortalLogoUrl"
  | "customerPortalLogoUrl"
  | "driverPortalLogoUrl"
  | "pdfLogoUrl"
  | "faviconUrl";

type TruckPhotoSlotKey =
  | "fleetDryVanImage"
  | "fleetReeferImage"
  | "fleetFlatbedImage"
  | "fleetBoxTruckImage"
  | "terminalImage"
  | "warehouseImage";

interface SlotMeta<K extends string> {
  key: K;
  titleTr: string;
  titleEn: string;
  titleRu: string;
  whereTr: string;
  whereEn: string;
  hintTr?: string;
}

const LOGO_SLOTS: SlotMeta<LogoSlotKey>[] = [
  {
    key: "navbarLogoUrl",
    titleTr: "Üst Menü Logosu (Navbar)",
    titleEn: "Header Navbar Logo",
    titleRu: "Логотип в шапке (Navbar)",
    whereTr: "Tüm sayfaların en üst çubuğu",
    whereEn: "Top navigation bar on every page",
  },
  {
    key: "footerLogoUrl",
    titleTr: "Alt Bilgi Logosu (Footer)",
    titleEn: "Footer Logo",
    titleRu: "Логотип в футере",
    whereTr: "Tüm sayfaların en alt kurumsal alanı",
    whereEn: "Bottom corporate footer across the site",
  },
  {
    key: "introLogoUrl",
    titleTr: "Site Açılış Animasyonu (5sn Intro)",
    titleEn: "5s Intro Splash Logo",
    titleRu: "Логотип заставки (5 сек)",
    whereTr: "Site ilk açılışta ekrana gelen logo",
    whereEn: "Full-screen welcome animation on entry",
  },
  {
    key: "maintenanceLogoUrl",
    titleTr: "Bakım / Güncelleme Modu Logosu",
    titleEn: "Maintenance Overlay Logo",
    titleRu: "Логотип режима обслуживания",
    whereTr: "Site Güncelleme Modu ON yapıldığında görünür",
    whereEn: "Displayed when Site Update Mode is ON",
  },
  {
    key: "corridorTruckLogoUrl",
    titleTr: "Hareketli Koridor Tırı Dorse Logosu",
    titleEn: "Animated Corridor Truck Logo",
    titleRu: "Логотип на прицепе анимации",
    whereTr: "Ana sayfadaki hareketli tır dorse yanı",
    whereEn: "Side of the animated highway truck SVG",
  },
  {
    key: "adminPortalLogoUrl",
    titleTr: "Admin Giriş & Kontrol Paneli Logosu",
    titleEn: "Admin Login & Console Header Logo",
    titleRu: "Логотип входа и админ-панели",
    whereTr: "Yönetici giriş ekranı ve panel üst barı",
    whereEn: "Admin sign-in page & console header",
  },
  {
    key: "customerPortalLogoUrl",
    titleTr: "Müşteri Portalı Giriş Logosu",
    titleEn: "Customer Portal Login Logo",
    titleRu: "Логотип портала клиентов",
    whereTr: "Shipper / Customer giriş ve kayıt sayfası",
    whereEn: "Shipper Sign-In & Registration screen",
  },
  {
    key: "driverPortalLogoUrl",
    titleTr: "Sürücü Portalı Giriş Logosu",
    titleEn: "Driver Portal Login Logo",
    titleRu: "Логотип портала водителей",
    whereTr: "Driver Mobile Portal giriş sayfası",
    whereEn: "Driver Mobile Portal sign-in screen",
  },
  {
    key: "pdfLogoUrl",
    titleTr: "PDF Teklif & Rapor Logosu",
    titleEn: "PDF Quotes & Reports Logo",
    titleRu: "Логотип в PDF отчетах",
    whereTr: "Fiyat teklifi PDF'i ve admin PDF raporları",
    whereEn: "Generated Freight Quote & Admin Report PDFs",
    hintTr: "PDF uyumluluğu için JPG veya PNG dosyası önerilir.",
  },
  {
    key: "faviconUrl",
    titleTr: "Tarayıcı Sekme İkonu (Favicon)",
    titleEn: "Browser Tab Favicon & Apple Icon",
    titleRu: "Иконка вкладки (Favicon)",
    whereTr: "Tarayıcı sekmesi, yer imleri ve telefon ikonu",
    whereEn: "Browser tab & mobile shortcut icon",
  },
];

const TRUCK_PHOTO_SLOTS: SlotMeta<TruckPhotoSlotKey>[] = [
  {
    key: "fleetDryVanImage",
    titleTr: "53' Dry Van & Sürücü Kariyer Tırı",
    titleEn: "53' Dry Van & Driver Careers Photo",
    titleRu: "Тягач 53' Dry Van и карьера",
    whereTr: "/fleet kartı ve /careers/driver sayfası",
    whereEn: "/fleet equipment card & /careers/driver page",
  },
  {
    key: "fleetReeferImage",
    titleTr: "Soğuk Zincir Reefer Kamyonu",
    titleEn: "Cold-Chain Reefer Truck Photo",
    titleRu: "Рефрижератор (Reefer)",
    whereTr: "/fleet Soğuk Zincir kartı",
    whereEn: "/fleet Temperature-Controlled Reefer card",
  },
  {
    key: "fleetFlatbedImage",
    titleTr: "Sınır Ötesi / Flatbed Tırı",
    titleEn: "Cross-Border / Flatbed Truck Photo",
    titleRu: "Международный тягач (Flatbed)",
    whereTr: "/fleet Flatbed & Step-Deck kartı",
    whereEn: "/fleet Flatbed & Step-Deck card",
  },
  {
    key: "fleetBoxTruckImage",
    titleTr: "Şehir İçi Dağıtım Box Truck (Last-Mile)",
    titleEn: "Urban Box Truck (Last-Mile) Photo",
    titleRu: "Городской фургон (Last-Mile)",
    whereTr: "/fleet 26' Liftgate Box Truck kartı",
    whereEn: "/fleet 26' Liftgate Box Truck card",
  },
  {
    key: "terminalImage",
    titleTr: "Hakkımızda & Terminal Filo Fotoğrafı",
    titleEn: "About Us & Terminal Fleet Photo",
    titleRu: "Фото терминала и автопарка (О нас)",
    whereTr: "/about sayfası ana terminal görseli",
    whereEn: "/about page hero terminal fleet image",
  },
  {
    key: "warehouseImage",
    titleTr: "Depo & Lojistik Dağıtım Merkezi",
    titleEn: "Warehouse & Distribution Facility",
    titleRu: "Склад и распределительный центр",
    whereTr: "Depolama ve LTL referans görseli",
    whereEn: "Warehousing & LTL reference visual",
  },
];

export default function AdminLogoManagerTab({
  adminToken,
  siteConfig,
  services,
  postAction,
}: AdminLogoManagerTabProps) {
  const { lang } = useLanguage();
  const { refreshSiteConfig } = useSiteConfig();

  const [cfg, setCfg] = useState<SiteConfigType>(() => mergeSiteConfig(siteConfig));
  const [uploadedFiles, setUploadedFiles] = useState<UploadedBrandFile[]>([]);
  const [builtInGallery, setBuiltInGallery] = useState<BuiltInAssetItem[]>([]);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [svcImages, setSvcImages] = useState<Record<number, string>>({});
  const [imgDims, setImgDims] = useState<Record<string, string>>({});

  const t = (trText: string, enText: string, ruText?: string) =>
    lang === "tr" ? trText : lang === "ru" ? ruText || enText : enText;

  useEffect(() => {
    setCfg(mergeSiteConfig(siteConfig));
    setDirty(false);
  }, [siteConfig]);

  useEffect(() => {
    const nextSvc: Record<number, string> = {};
    for (const s of services) {
      nextSvc[Number(s.id)] = String(s.image || "");
    }
    setSvcImages(nextSvc);
  }, [services]);

  async function loadMediaGallery() {
    try {
      const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/brand-upload`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        uploaded?: UploadedBrandFile[];
        builtIn?: BuiltInAssetItem[];
      };
      if (Array.isArray(json.uploaded)) setUploadedFiles(json.uploaded);
      if (Array.isArray(json.builtIn)) setBuiltInGallery(json.builtIn);
    } catch {
      // ignore non-fatal gallery fetch issue
    }
  }

  useEffect(() => {
    void loadMediaGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  async function persistSiteConfig(nextConfig: SiteConfigType, message: string) {
    setSavingAll(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const normalized = mergeSiteConfig(nextConfig);
      const ok = await postAction({ action: "save_site_config", config: normalized }, message);
      if (ok) {
        setCfg(normalized);
        setDirty(false);
        setStatusMsg(message);
        await refreshSiteConfig();
      }
    } finally {
      setSavingAll(false);
    }
  }

  async function uploadAssetFile(file: File, slotName: string): Promise<string | null> {
    setUploadingSlot(slotName);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const form = new FormData();
      form.append("slot", slotName);
      form.append("file", file);
      const res = await fetch(`/api/ops/${encodeURIComponent(adminToken)}/brand-upload`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { error?: string; url?: string };
      if (!res.ok || !json.url) {
        setErrorMsg(json.error || t("Görsel yüklenemedi.", "Failed to upload image."));
        return null;
      }
      await loadMediaGallery();
      return json.url;
    } catch {
      setErrorMsg(t("Yükleme sırasında ağ hatası oluştu.", "Network error while uploading image."));
      return null;
    } finally {
      setUploadingSlot(null);
    }
  }

  async function handleMasterUpload(file: File, applyAllImmediately: boolean) {
    const url = await uploadAssetFile(file, "master-logo");
    if (!url) return;
    const nextBrand: BrandAssetsConfig = applyAllImmediately
      ? {
          ...cfg.brandAssets,
          introLogoUrl: url,
          navbarLogoUrl: url,
          footerLogoUrl: url,
          maintenanceLogoUrl: url,
          corridorTruckLogoUrl: url,
          adminPortalLogoUrl: url,
          customerPortalLogoUrl: url,
          driverPortalLogoUrl: url,
          pdfLogoUrl: url,
          faviconUrl: url,
        }
      : cfg.brandAssets;
    const nextCfg: SiteConfigType = {
      ...cfg,
      logoUrl: url,
      brandAssets: nextBrand,
    };
    await persistSiteConfig(
      nextCfg,
      applyAllImmediately
        ? t(
            "Yeni logo yüklendi ve tüm site alanlarına (10 konum) uygulandı.",
            "New logo uploaded and applied to all 10 logo locations."
          )
        : t("Ana logo yüklendi ve kaydedildi.", "Master logo uploaded and saved.")
    );
  }

  function applyMasterLogoToAllSlots() {
    const masterUrl = (cfg.logoUrl || DEFAULT_BRAND_LOGO).trim() || DEFAULT_BRAND_LOGO;
    const nextCfg: SiteConfigType = {
      ...cfg,
      logoUrl: masterUrl,
      brandAssets: {
        ...cfg.brandAssets,
        introLogoUrl: masterUrl,
        navbarLogoUrl: masterUrl,
        footerLogoUrl: masterUrl,
        maintenanceLogoUrl: masterUrl,
        corridorTruckLogoUrl: masterUrl,
        adminPortalLogoUrl: masterUrl,
        customerPortalLogoUrl: masterUrl,
        driverPortalLogoUrl: masterUrl,
        pdfLogoUrl: masterUrl,
        faviconUrl: masterUrl,
      },
    };
    void persistSiteConfig(
      nextCfg,
      t(
        "Ana logo tüm 10 logo konumuna eşitlendi ve canlıya alındı.",
        "Master logo applied to all 10 logo locations cleanly."
      )
    );
  }

  function resetAllToDefault() {
    const nextCfg: SiteConfigType = {
      ...cfg,
      logoUrl: DEFAULT_BRAND_LOGO,
      brandAssets: { ...DEFAULT_BRAND_ASSETS },
      hero: { ...cfg.hero, heroImage: DEFAULT_SITE_CONFIG.hero.heroImage },
    };
    void persistSiteConfig(
      nextCfg,
      t("Tüm logo ve varsayılan görseller ilk haline sıfırlandı.", "All logos and default brand media restored.")
    );
  }

  function updateBrandSlot(key: keyof BrandAssetsConfig, value: string, saveNow = false) {
    const nextCfg: SiteConfigType = {
      ...cfg,
      brandAssets: {
        ...cfg.brandAssets,
        [key]: value,
      },
    };
    setCfg(nextCfg);
    setDirty(true);
    if (saveNow) {
      void persistSiteConfig(
        nextCfg,
        t("Görsel güncellendi ve canlıya alındı.", "Brand image updated and saved.")
      );
    }
  }

  function updateHeroImage(value: string, saveNow = false) {
    const nextCfg: SiteConfigType = {
      ...cfg,
      hero: {
        ...cfg.hero,
        heroImage: value,
      },
    };
    setCfg(nextCfg);
    setDirty(true);
    if (saveNow) {
      void persistSiteConfig(
        nextCfg,
        t("Ana sayfa Hero tır görseli güncellendi.", "Homepage Hero truck photo updated.")
      );
    }
  }

  async function handleSlotFileUpload(key: keyof BrandAssetsConfig | "heroImage", file: File) {
    const url = await uploadAssetFile(file, key);
    if (!url) return;
    if (key === "heroImage") {
      updateHeroImage(url, true);
    } else {
      updateBrandSlot(key, url, true);
    }
  }

  async function handleServiceImageUpload(serviceId: number, file: File) {
    const url = await uploadAssetFile(file, `service-${serviceId}`);
    if (!url) return;
    setSvcImages((prev) => ({ ...prev, [serviceId]: url }));
    const ok = await postAction(
      { action: "update_service_image", serviceId, image: url },
      t("Hizmet görseli güncellendi ve canlıya alındı.", "Service photo updated and saved.")
    );
    if (ok) {
      await refreshSiteConfig();
    }
  }

  async function saveServiceImageManual(serviceId: number) {
    const url = (svcImages[serviceId] || "").trim();
    if (!url) return;
    const ok = await postAction(
      { action: "update_service_image", serviceId, image: url },
      t("Hizmet görseli kaydedildi.", "Service image saved.")
    );
    if (ok) {
      await refreshSiteConfig();
    }
  }

  async function handleDeleteUploadedAsset(filename: string) {
    setErrorMsg("");
    const res = await fetch(
      `/api/ops/${encodeURIComponent(adminToken)}/brand-upload?filename=${encodeURIComponent(filename)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setStatusMsg(t(`${filename} galeriden silindi.`, `Deleted ${filename}.`));
      await loadMediaGallery();
    } else {
      const json = (await res.json()) as { error?: string };
      setErrorMsg(json.error || t("Silinemedi.", "Could not delete file."));
    }
  }

  const galleryOptions = [
    ...uploadedFiles.map((f) => ({
      label: `[Yüklenen] ${f.filename}`,
      url: f.url,
    })),
    ...builtInGallery.map((b) => ({
      label: `[Yerleşik] ${b.label}`,
      url: b.url,
    })),
  ];

  const handleImgLoad = (id: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight) {
      setImgDims((prev) => ({ ...prev, [id]: `${img.naturalWidth}×${img.naturalHeight}px` }));
    }
  };

  return (
    <div className="space-y-6">
      {/* STICKY ACTION & STATUS BAR */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 border border-[#D4E4F7] bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#102B50] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1769D2]" />
              {t(
                "Logo ve Marka Görselleri Kontrol Merkezi",
                "Logo & Brand Media Control Center",
                "Центр управления логотипами и медиа"
              )}
            </h2>
            <p className="text-xs text-[#202B38]/75 mt-1">
              {t(
                "Sitenin her noktasındaki logoları ve kamyon/hizmet fotoğraflarını buradan tek tek veya tek tıkla manuel değiştirip düzenleyebilirsiniz. Yüklediğiniz dosyalar sunucuda kalıcı olarak saklanır.",
                "Upload, replace, or manually override every corporate logo and truck photo across the entire website. Uploaded assets persist on the server volume."
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetAllToDefault}
              disabled={savingAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F4F8FC] hover:bg-[#EAF2FB] border border-[#D4E4F7] text-xs font-bold text-[#102B50]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t("Varsayılana Sıfırla", "Reset Defaults")}
            </button>
            <button
              type="button"
              onClick={() =>
                void persistSiteConfig(
                  cfg,
                  t("Tüm logo ve görsel ayarları canlıya kaydedildi.", "All logo and media changes saved.")
                )
              }
              disabled={savingAll}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-sm transition-all cursor-pointer ${
                dirty
                  ? "bg-amber-500 hover:bg-amber-600 text-white animate-pulse"
                  : "blue-accent-gradient text-white"
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {savingAll
                ? t("Kaydediliyor...", "Saving...")
                : dirty
                  ? t("Değişiklikleri Kaydet (Canlıya Al)", "Save Changes Now")
                  : t("Tüm Ayarları Kaydet", "Save All Media")}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMsg}
          </div>
        )}

        {/* MASTER LOGO SYNC CARD */}
        <div className="rounded-2xl p-4 sm:p-5 bg-[#F4F8FC] border border-[#DCE8F5] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-white border border-[#DCE8F5] p-4 min-h-[135px]">
            <img
              src={cfg.logoUrl || DEFAULT_BRAND_LOGO}
              alt="Master Corporate Logo"
              onLoad={(e) => handleImgLoad("master", e)}
              className="tu-brand-logo-img max-h-24 w-auto object-contain"
            />
            <span className="mt-2 text-[10px] font-mono text-[#202B38]/60">
              {imgDims["master"] ? `${imgDims["master"]} · ` : ""}
              {cfg.logoUrl || DEFAULT_BRAND_LOGO}
            </span>
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1769D2]">
                {t("Ana Kurumsal Logo (Tüm Siteye Tek Tıkla Uygula)", "Master Corporate Logo (One-Click Global Sync)")}
              </div>
              <p className="text-xs text-[#202B38]/75 mt-0.5">
                {t(
                  "Yeni logonuzu bilgisayarınızdan yükleyip tek tıkla Navbar, Footer, Açılış Animasyonu, Bakım Ekranı, Hareketli Tır, Portallar, PDF ve Favicon dahil 10 yerin tamamına uygulayabilirsiniz.",
                  "Upload a new logo file or enter a URL below, then apply it across all 10 corporate logo slots with one click."
                )}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 text-xs">
              <input
                type="text"
                value={cfg.logoUrl}
                onChange={(e) => {
                  setCfg({ ...cfg, logoUrl: e.target.value });
                  setDirty(true);
                }}
                placeholder="/images/turan-union-logo.jpg"
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#D4E4F7] bg-white font-mono text-xs"
              />
              <button
                type="button"
                onClick={applyMasterLogoToAllSlots}
                disabled={savingAll}
                className="px-4 py-2.5 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white font-bold text-xs shrink-0 transition-colors cursor-pointer"
              >
                {t("Tüm 10 Logoya Uygula & Kaydet", "Apply to All 10 Slots & Save")}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1769D2] hover:bg-[#102B50] text-white text-xs font-bold cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                {uploadingSlot === "master-logo"
                  ? t("Yükleniyor...", "Uploading...")
                  : t("Yeni Logo Yükle ve Tümüne Uygula", "Upload New Logo & Apply Everywhere")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMasterUpload(f, true);
                    e.target.value = "";
                  }}
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#EAF2FB] border border-[#D4E4F7] text-[#102B50] text-xs font-bold cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5 text-[#1769D2]" />
                {t("Sadece Ana Logoyu Değiştir", "Upload Master Only")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMasterUpload(f, false);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: ALL 10 SITE LOGO LOCATIONS (INDIVIDUAL MANUAL CONTROL) */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1769D2]" />
            {t(
              "1. Bölüm: Site Genelindeki Tüm Logo Alanları (10 Ayrı Konum)",
              "Section 1: All Corporate Logo Slots Across Website (10 Locations)"
            )}
          </h3>
          <span className="text-[11px] font-semibold text-[#1769D2] bg-[#F4F8FC] border border-[#DCE8F5] px-3 py-1 rounded-full">
            {t("Her alanı ayrı ayrı özelleştirebilirsiniz", "Customize any slot independently")}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LOGO_SLOTS.map((slot) => {
            const currentVal = cfg.brandAssets?.[slot.key] ?? DEFAULT_BRAND_ASSETS[slot.key];
            const isUploadingThis = uploadingSlot === slot.key;
            return (
              <div
                key={slot.key}
                className="rounded-2xl p-4 bg-[#F4F8FC] border border-[#DCE8F5] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#102B50]">
                      {lang === "tr" ? slot.titleTr : lang === "ru" ? slot.titleRu : slot.titleEn}
                    </div>
                    <div className="text-[11px] text-[#202B38]/70 mt-0.5">
                      {lang === "tr" ? slot.whereTr : slot.whereEn}
                    </div>
                    {slot.hintTr && lang === "tr" && (
                      <div className="text-[10px] text-amber-700 font-semibold mt-0.5">{slot.hintTr}</div>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#1769D2] bg-white px-2 py-0.5 rounded-md border border-[#DCE8F5] shrink-0">
                    {imgDims[slot.key] || "—"}
                  </span>
                </div>

                {/* Live Logo Preview Box */}
                <div className="rounded-xl bg-white border border-[#D4E4F7] p-3 h-24 flex items-center justify-center overflow-hidden">
                  {currentVal ? (
                    <img
                      src={currentVal}
                      alt={slot.titleEn}
                      onLoad={(e) => handleImgLoad(slot.key, e)}
                      className="tu-brand-logo-img max-h-16 max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-[#202B38]/50">
                      {t("Logo gizli (metin rozeti gösterilir)", "Hidden (shows text brand badge)")}
                    </span>
                  )}
                </div>

                {/* URL Input & Quick Controls */}
                <div className="space-y-2 text-xs">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={currentVal}
                      onChange={(e) => updateBrandSlot(slot.key, e.target.value, false)}
                      placeholder="/images/turan-union-logo.jpg"
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[#D4E4F7] bg-white font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => updateBrandSlot(slot.key, currentVal, true)}
                      disabled={savingAll}
                      title={t("Bu alanı kaydet", "Save this slot")}
                      className="px-3 py-2 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      {t("Kaydet", "Save")}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1769D2] hover:bg-[#102B50] text-white text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      {isUploadingThis ? t("Yükleniyor...", "Uploading...") : t("Dosya Yükle", "Upload")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleSlotFileUpload(slot.key, f);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) updateBrandSlot(slot.key, e.target.value, true);
                      }}
                      className="flex-1 min-w-[120px] px-2 py-1.5 rounded-lg border border-[#D4E4F7] bg-white text-[11px] font-semibold text-[#102B50]"
                    >
                      <option value="">{t("Galeriden Seç...", "Pick from Gallery...")}</option>
                      {galleryOptions.map((g) => (
                        <option key={g.url} value={g.url}>
                          {g.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => updateBrandSlot(slot.key, cfg.logoUrl || DEFAULT_BRAND_LOGO, true)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D4E4F7] text-[11px] font-bold text-[#1769D2] hover:bg-[#EAF2FB]"
                      title={t("Ana Logoyu Kopyala", "Copy Master Logo")}
                    >
                      {t("Ana Logo", "Use Master")}
                    </button>

                    <button
                      type="button"
                      onClick={() => updateBrandSlot(slot.key, DEFAULT_BRAND_ASSETS[slot.key], true)}
                      className="p-1.5 rounded-lg bg-white border border-[#D4E4F7] text-[#202B38]/70 hover:text-[#102B50]"
                      title={t("Varsayılana Sıfırla", "Reset slot")}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: HERO & TRUCK / FLEET PHOTO SLOTS */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#1769D2]" />
            {t(
              "2. Bölüm: Kamyon, Filo ve Vitrin Fotoğrafları (Logolu Araç Görselleri)",
              "Section 2: Truck, Fleet & Showcase Photos (Branded Fleet Assets)"
            )}
          </h3>
          <span className="text-[11px] font-semibold text-[#1769D2] bg-[#F4F8FC] border border-[#DCE8F5] px-3 py-1 rounded-full">
            {t("Üzerinde logo bulunan kamyon ve sayfa fotoğrafları", "Manage all fleet and page truck photos")}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Special Card for Homepage Hero Truck */}
          <div className="rounded-2xl p-4 bg-[#F4F8FC] border border-[#DCE8F5] flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-[#102B50]">
                  {t("Ana Sayfa Vitrin (Hero) Tır Fotoğrafı", "Homepage Hero Truck Photo")}
                </div>
                <div className="text-[11px] text-[#202B38]/70 mt-0.5">
                  {t("Ana sayfanın en üstündeki büyük tır görseli", "Full-bleed Hero background on /")}
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#1769D2] bg-white px-2 py-0.5 rounded-md border border-[#DCE8F5] shrink-0">
                {imgDims["heroImage"] || "—"}
              </span>
            </div>

            <div className="rounded-xl overflow-hidden bg-white border border-[#D4E4F7] h-36">
              <img
                src={cfg.hero.heroImage || "/images/hero-semi-truck.jpg"}
                alt="Hero Semi Truck"
                onLoad={(e) => handleImgLoad("heroImage", e)}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={cfg.hero.heroImage}
                  onChange={(e) => updateHeroImage(e.target.value, false)}
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[#D4E4F7] bg-white font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => updateHeroImage(cfg.hero.heroImage, true)}
                  disabled={savingAll}
                  className="px-3 py-2 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  {t("Kaydet", "Save")}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1769D2] hover:bg-[#102B50] text-white text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3 h-3" />
                  {uploadingSlot === "heroImage" ? t("Yükleniyor...", "Uploading...") : t("Foto Yükle", "Upload")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleSlotFileUpload("heroImage", f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) updateHeroImage(e.target.value, true);
                  }}
                  className="flex-1 min-w-[110px] px-2 py-1.5 rounded-lg border border-[#D4E4F7] bg-white text-[11px] font-semibold text-[#102B50]"
                >
                  <option value="">{t("Galeriden Seç...", "Gallery...")}</option>
                  {galleryOptions.map((g) => (
                    <option key={g.url} value={g.url}>
                      {g.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => updateHeroImage(DEFAULT_SITE_CONFIG.hero.heroImage, true)}
                  className="p-1.5 rounded-lg bg-white border border-[#D4E4F7] text-[#202B38]/70 hover:text-[#102B50]"
                  title={t("Varsayılana Sıfırla", "Reset")}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Brand Asset Fleet / Terminal Cards */}
          {TRUCK_PHOTO_SLOTS.map((slot) => {
            const currentVal = cfg.brandAssets?.[slot.key] ?? DEFAULT_BRAND_ASSETS[slot.key];
            const isUploadingThis = uploadingSlot === slot.key;
            return (
              <div
                key={slot.key}
                className="rounded-2xl p-4 bg-[#F4F8FC] border border-[#DCE8F5] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-[#102B50]">
                      {lang === "tr" ? slot.titleTr : lang === "ru" ? slot.titleRu : slot.titleEn}
                    </div>
                    <div className="text-[11px] text-[#202B38]/70 mt-0.5">
                      {lang === "tr" ? slot.whereTr : slot.whereEn}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#1769D2] bg-white px-2 py-0.5 rounded-md border border-[#DCE8F5] shrink-0">
                    {imgDims[slot.key] || "—"}
                  </span>
                </div>

                <div className="rounded-xl overflow-hidden bg-white border border-[#D4E4F7] h-36">
                  <img
                    src={currentVal}
                    alt={slot.titleEn}
                    onLoad={(e) => handleImgLoad(slot.key, e)}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={currentVal}
                      onChange={(e) => updateBrandSlot(slot.key, e.target.value, false)}
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[#D4E4F7] bg-white font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => updateBrandSlot(slot.key, currentVal, true)}
                      disabled={savingAll}
                      className="px-3 py-2 rounded-xl bg-[#102B50] hover:bg-[#1769D2] text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      {t("Kaydet", "Save")}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1769D2] hover:bg-[#102B50] text-white text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      {isUploadingThis ? t("Yükleniyor...", "Uploading...") : t("Foto Yükle", "Upload")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleSlotFileUpload(slot.key, f);
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) updateBrandSlot(slot.key, e.target.value, true);
                      }}
                      className="flex-1 min-w-[110px] px-2 py-1.5 rounded-lg border border-[#D4E4F7] bg-white text-[11px] font-semibold text-[#102B50]"
                    >
                      <option value="">{t("Galeriden Seç...", "Gallery...")}</option>
                      {galleryOptions.map((g) => (
                        <option key={g.url} value={g.url}>
                          {g.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => updateBrandSlot(slot.key, DEFAULT_BRAND_ASSETS[slot.key], true)}
                      className="p-1.5 rounded-lg bg-white border border-[#D4E4F7] text-[#202B38]/70 hover:text-[#102B50]"
                      title={t("Varsayılana Sıfırla", "Reset")}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: MANAGED SERVICE CARDS PHOTOS */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#102B50]">
            {t(
              "3. Bölüm: Hizmet Kartı Görselleri (/services ve Ana Sayfa)",
              "Section 3: Managed Service Card Photos (/services & Homepage)"
            )}
          </h3>
          <span className="text-[11px] text-[#202B38]/65">
            {t("Her hizmet kartındaki tır fotoğrafını doğrudan güncelleyin", "Replace any service card truck image")}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {services.map((svc) => {
            const id = Number(svc.id);
            const imgVal = svcImages[id] ?? String(svc.image || "");
            const slotId = `service-${id}`;
            return (
              <div
                key={id}
                className="rounded-2xl p-3.5 bg-[#F4F8FC] border border-[#DCE8F5] flex flex-col justify-between gap-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-[#102B50] truncate">{String(svc.title)}</div>
                  <div className="text-[10px] font-mono text-[#1769D2] truncate">/services/{String(svc.slug)}</div>
                </div>

                <div className="rounded-xl overflow-hidden bg-white border border-[#D4E4F7] h-28">
                  <img src={imgVal} alt={String(svc.title)} className="w-full h-full object-cover" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={imgVal}
                      onChange={(e) => setSvcImages((prev) => ({ ...prev, [id]: e.target.value }))}
                      className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-[#D4E4F7] bg-white font-mono text-[10px]"
                    />
                    <button
                      type="button"
                      onClick={() => void saveServiceImageManual(id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#102B50] text-white font-bold text-[10px] shrink-0 cursor-pointer"
                    >
                      {t("Kaydet", "Save")}
                    </button>
                  </div>
                  <label className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1769D2] hover:bg-[#102B50] text-white text-[11px] font-bold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    {uploadingSlot === slotId ? t("Yükleniyor...", "Uploading...") : t("Yeni Foto Yükle", "Upload Photo")}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleServiceImageUpload(id, f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: PERSISTENT UPLOADED MEDIA GALLERY */}
      <div className="enterprise-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#102B50]">
            {t(
              `4. Bölüm: Sunucuya Yüklenen Logo & Medya Galerisi (${uploadedFiles.length} dosya)`,
              `Section 4: Server Media Library (${uploadedFiles.length} uploaded)`
            )}
          </h3>
          <span className="text-[11px] text-[#202B38]/65">
            {t("Buradan bağlantıyı kopyalayıp herhangi bir alana yapıştırabilirsiniz", "Copy any URL or apply to Master Logo")}
          </span>
        </div>

        {uploadedFiles.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F4F8FC] border border-dashed border-[#BFD5EE] text-center text-xs text-[#202B38]/70">
            {t(
              'Henüz özel yüklenmiş logo veya fotoğraf yok. Yukarıdaki "Dosya Yükle" veya "Foto Yükle" butonlarını kullanarak kalıcı olarak yükleyebilirsiniz.',
              "No custom files uploaded yet. Use any Upload button above to add persistent brand assets."
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            {uploadedFiles.map((f) => (
              <div key={f.filename} className="rounded-xl border border-[#DCE8F5] bg-[#F4F8FC] p-2.5 flex flex-col justify-between gap-2">
                <div className="h-24 rounded-lg bg-white border border-[#E2ECF7] overflow-hidden flex items-center justify-center p-1">
                  <img src={f.url} alt={f.filename} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-[#102B50] truncate" title={f.filename}>
                    {f.filename}
                  </div>
                  <div className="text-[10px] text-[#202B38]/60">{Math.round(f.sizeBytes / 1024)} KB</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(f.url);
                      setStatusMsg(t(`Kopyalandı: ${f.url}`, `Copied: ${f.url}`));
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#D4E4F7] text-[10px] font-bold text-[#1769D2]"
                  >
                    <Copy className="w-3 h-3" /> URL
                  </button>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1 rounded-lg bg-white border border-[#D4E4F7] text-[#102B50]"
                    title="Open"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleDeleteUploadedAsset(f.filename)}
                    className="p-1 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50"
                    title={t("Sil", "Delete")}
                  >
                    <Trash2 className="w-3 h-3" />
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
