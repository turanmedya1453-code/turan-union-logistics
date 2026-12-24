"use client";

import React, { useEffect, useState } from "react";
import { Palette, Layout, Menu as MenuIcon, Briefcase, Megaphone, FilePlus2, Trash2, Save, ExternalLink, ImagePlus } from "lucide-react";
import type { SiteConfigType } from "@/components/SiteConfigProvider";
import { useLanguage } from "@/components/LanguageProvider";

interface AdminSiteCmsTabProps {
  siteConfig: SiteConfigType;
  services: Array<Record<string, unknown>>;
  campaigns: Array<Record<string, unknown>>;
  customPages: Array<Record<string, unknown>>;
  onOpenLogoManager?: () => void;
  postAction: (payload: Record<string, unknown>, msg: string) => Promise<unknown>;
}

export default function AdminSiteCmsTab({
  siteConfig,
  services,
  campaigns,
  customPages,
  onOpenLogoManager,
  postAction,
}: AdminSiteCmsTabProps) {
  const { lang } = useLanguage();
  const [cfg, setCfg] = useState<SiteConfigType>(siteConfig);

  useEffect(() => {
    setCfg(siteConfig);
  }, [siteConfig]);
  const [newNavLabel, setNewNavLabel] = useState("");
  const [newNavHref, setNewNavHref] = useState("/");

  const [svcForm, setSvcForm] = useState({
    id: undefined as number | undefined,
    slug: "",
    title: "",
    shortTitle: "",
    tagline: "",
    description: "",
    image: "/images/hero-semi-truck.jpg",
    sla: "99.4% Target SLA",
    capacity: "Up to 45,000 lbs",
    coverage: "All 48 US States",
    active: true,
  });

  const [campForm, setCampForm] = useState({
    id: undefined as number | undefined,
    title: "",
    badgeText: "PROMO",
    description: "",
    ctaLabel: "Get Quote",
    ctaHref: "/quote",
    discountPct: 0,
    active: true,
  });

  const [pageForm, setPageForm] = useState({
    id: undefined as number | undefined,
    slug: "",
    title: "",
    subtitle: "",
    heroImage: "/images/warehouse-distribution.jpg",
    bodyContent: "",
    ctaLabel: "Contact Dispatch",
    ctaHref: "/contact",
    showInNav: true,
    published: true,
  });

  return (
    <div className="space-y-6">
      {/* 1. BRAND, COLORS, HERO & CONTACT */}
      <div className="enterprise-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Tam Site Kontrolü: Marka, Renkler, Hero ve İletişim" : lang === "ru" ? "Полное управление сайтом: бренд, цвета, Hero и контакты" : "Full Site Control: Brand, Colors, Hero & Contact"}
          </h2>
          <button
            type="button"
            onClick={() => postAction({ action: "save_site_config", config: cfg }, lang === "tr" ? "Site tasarımı ve ayarları güncellendi." : "Site configuration saved.")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> {lang === "tr" ? "Tüm Tasarımı Kaydet" : lang === "ru" ? "Сохранить настройки" : "Save Site Config"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Brand Name</label>
            <input type="text" value={cfg.brandName} onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Brand Subtitle</label>
            <input type="text" value={cfg.brandSubtitle} onChange={(e) => setCfg({ ...cfg, brandSubtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="font-semibold text-[#102B50]">Logo Image URL (Optional)</label>
              {onOpenLogoManager && (
                <button
                  type="button"
                  onClick={onOpenLogoManager}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1769D2] hover:underline"
                >
                  <ImagePlus className="w-3 h-3" />
                  {lang === "tr" ? "Tüm Logoları Yönet →" : "Manage All Logos →"}
                </button>
              )}
            </div>
            <input type="text" value={cfg.logoUrl} onChange={(e) => setCfg({ ...cfg, logoUrl: e.target.value })} placeholder="/images/turan-union-logo.jpg" className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
        </div>

        {/* Color Pickers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          {(["navyPrimary", "blueSecondary", "blueAccent", "bgSoft"] as const).map((ck) => (
            <div key={ck} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#102B50]">{ck}</div>
                <div className="font-mono text-[10px] text-[#202B38]/70">{cfg.colors[ck]}</div>
              </div>
              <input
                type="color"
                value={cfg.colors[ck]}
                onChange={(e) => setCfg({ ...cfg, colors: { ...cfg.colors, [ck]: e.target.value } })}
                className="w-9 h-9 rounded-lg border-0 cursor-pointer bg-transparent"
              />
            </div>
          ))}
        </div>

        {/* Hero Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-[#E2ECF7]">
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Hero Headline</label>
            <input type="text" value={cfg.hero.headline} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, headline: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Hero Subheadline</label>
            <input type="text" value={cfg.hero.subheadline} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, subheadline: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Hero Badge</label>
            <input type="text" value={cfg.hero.badge} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, badge: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div>
            <label className="font-semibold text-[#102B50] block mb-1">Hero Image URL</label>
            <input type="text" value={cfg.hero.heroImage} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, heroImage: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Primary CTA Label</label>
              <input type="text" value={cfg.hero.primaryCtaLabel} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, primaryCtaLabel: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Primary CTA Link</label>
              <input type="text" value={cfg.hero.primaryCtaHref} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, primaryCtaHref: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Secondary CTA Label</label>
              <input type="text" value={cfg.hero.secondaryCtaLabel} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, secondaryCtaLabel: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
            <div>
              <label className="font-semibold text-[#102B50] block mb-1">Secondary CTA Link</label>
              <input type="text" value={cfg.hero.secondaryCtaHref} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, secondaryCtaHref: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#E2ECF7]">
          <input type="text" value={cfg.contact.utilityNotice} onChange={(e) => setCfg({ ...cfg, contact: { ...cfg.contact, utilityNotice: e.target.value } })} placeholder="Top Notice" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          <input type="text" value={cfg.contact.phone} onChange={(e) => setCfg({ ...cfg, contact: { ...cfg.contact, phone: e.target.value } })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          <input type="text" value={cfg.contact.email} onChange={(e) => setCfg({ ...cfg, contact: { ...cfg.contact, email: e.target.value } })} placeholder="Email" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
          <input type="text" value={cfg.contact.hqAddress} onChange={(e) => setCfg({ ...cfg, contact: { ...cfg.contact, hqAddress: e.target.value } })} placeholder="HQ Address" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
        </div>
      </div>

      {/* 2. HOMEPAGE SECTIONS & NAVIGATION MENU */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Ana Sayfa Bölüm Görünürlüğü" : lang === "ru" ? "Видимость разделов главной" : "Homepage Section Visibility"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {(Object.keys(cfg.sections) as Array<keyof typeof cfg.sections>).map((secKey) => (
              <label key={secKey} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-[#102B50]">{secKey}</span>
                <input
                  type="checkbox"
                  checked={cfg.sections[secKey]}
                  onChange={(e) => setCfg({ ...cfg, sections: { ...cfg.sections, [secKey]: e.target.checked } })}
                  className="accent-[#1769D2] w-4 h-4"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => postAction({ action: "save_site_config", config: cfg }, "Section layout saved.")}
            className="px-4 py-2 rounded-xl bg-[#102B50] text-white text-xs font-bold"
          >
            {lang === "tr" ? "Bölümleri Uygula" : "Apply Sections"}
          </button>
        </div>

        <div className="enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <MenuIcon className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Menü Yönetimi" : lang === "ru" ? "Управление меню" : "Navigation Menu Manager"}
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto text-xs">
            {cfg.navItems.map((item, idx) => (
              <div key={item.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 sm:p-0 rounded-xl bg-[#F4F8FC] sm:bg-transparent">
                <input
                  type="checkbox"
                  checked={item.visible}
                  onChange={(e) => {
                    const next = [...cfg.navItems];
                    next[idx] = { ...item, visible: e.target.checked };
                    setCfg({ ...cfg, navItems: next });
                  }}
                />
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => {
                    const next = [...cfg.navItems];
                    next[idx] = { ...item, label: e.target.value };
                    setCfg({ ...cfg, navItems: next });
                  }}
                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-[#D4E4F7] bg-white"
                />
                <input
                  type="text"
                  value={item.href}
                  onChange={(e) => {
                    const next = [...cfg.navItems];
                    next[idx] = { ...item, href: e.target.value };
                    setCfg({ ...cfg, navItems: next });
                  }}
                  className="w-full sm:w-32 px-2.5 py-1.5 rounded-lg border border-[#D4E4F7] font-mono bg-white"
                />
                <button
                  type="button"
                  onClick={() => setCfg({ ...cfg, navItems: cfg.navItems.filter((_, i) => i !== idx) })}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 text-xs">
            <input type="text" value={newNavLabel} onChange={(e) => setNewNavLabel(e.target.value)} placeholder="New Label" className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#D4E4F7]" />
            <input type="text" value={newNavHref} onChange={(e) => setNewNavHref(e.target.value)} placeholder="/path" className="w-full sm:w-28 px-2.5 py-1.5 rounded-lg border border-[#D4E4F7]" />
            <button
              type="button"
              onClick={() => {
                if (!newNavLabel.trim()) return;
                setCfg({ ...cfg, navItems: [...cfg.navItems, { id: `nav-${Date.now()}`, label: newNavLabel.trim(), href: newNavHref.trim() || "/", visible: true }] });
                setNewNavLabel("");
              }}
              className="px-3 py-1.5 rounded-lg bg-[#F4F8FC] border border-[#DCE8F5] font-bold text-[#1769D2]"
            >
              + Add
            </button>
          </div>
          <button type="button" onClick={() => postAction({ action: "save_site_config", config: cfg }, "Menu updated.")} className="px-4 py-2 rounded-xl bg-[#1769D2] text-white text-xs font-bold">
            {lang === "tr" ? "Menüyü Kaydet" : "Save Menu"}
          </button>
        </div>
      </div>

      {/* 3. SERVICES CRUD */}
      <div className="enterprise-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[#1769D2]" />
          {lang === "tr" ? "Hizmetler Yönetimi (Ekle / Düzenle / Sil)" : lang === "ru" ? "Управление услугами" : "Services Manager (Add / Edit / Delete)"}
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await postAction({ action: "upsert_service", ...svcForm }, "Service saved.");
            setSvcForm({ id: undefined, slug: "", title: "", shortTitle: "", tagline: "", description: "", image: "/images/hero-semi-truck.jpg", sla: "99.4% Target SLA", capacity: "Up to 45,000 lbs", coverage: "All 48 US States", active: true });
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F4F8FC] p-4 rounded-xl border border-[#DCE8F5]"
        >
          <input required type="text" value={svcForm.slug} onChange={(e) => setSvcForm({ ...svcForm, slug: e.target.value })} placeholder="slug (e.g. cold-chain)" className="px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <input required type="text" value={svcForm.title} onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })} placeholder="Service Title" className="px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <input required type="text" value={svcForm.shortTitle} onChange={(e) => setSvcForm({ ...svcForm, shortTitle: e.target.value })} placeholder="Short Title" className="px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <input required type="text" value={svcForm.tagline} onChange={(e) => setSvcForm({ ...svcForm, tagline: e.target.value })} placeholder="Tagline" className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <input type="text" value={svcForm.image} onChange={(e) => setSvcForm({ ...svcForm, image: e.target.value })} placeholder="Image URL" className="px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <input required type="text" value={svcForm.description} onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })} placeholder="Detailed Description" className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D4E4F7] bg-white" />
          <div className="flex items-center gap-2">
            <button type="submit" className="flex-1 py-2 rounded-xl bg-[#1769D2] text-white font-bold">
              {svcForm.id ? "Update Service" : "+ Add Service"}
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {services.map((s) => (
            <div key={String(s.id)} className="p-3.5 rounded-xl border border-[#E2ECF7] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-[#102B50] truncate">{String(s.title)}</div>
                <div className="text-[#202B38]/65 truncate">/services/{String(s.slug)} · {s.active ? "Active" : "Hidden"}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setSvcForm({
                      id: Number(s.id),
                      slug: String(s.slug),
                      title: String(s.title),
                      shortTitle: String(s.short_title),
                      tagline: String(s.tagline),
                      description: String(s.description),
                      image: String(s.image),
                      sla: String(s.sla),
                      capacity: String(s.capacity),
                      coverage: String(s.coverage),
                      active: Boolean(s.active),
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#F4F8FC] text-[#1769D2] font-bold"
                >
                  Edit
                </button>
                <button type="button" onClick={() => postAction({ action: "delete_service", id: s.id }, "Service removed.")} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. CAMPAIGNS & CUSTOM PAGES BUILDER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Kampanya ve Duyuru Bandı" : lang === "ru" ? "Акции и баннеры" : "Campaigns & Promo Banner"}
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction({ action: "upsert_campaign", ...campForm }, "Campaign saved.");
              setCampForm({ id: undefined, title: "", badgeText: "PROMO", description: "", ctaLabel: "Get Quote", ctaHref: "/quote", discountPct: 0, active: true });
            }}
            className="space-y-2.5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input required type="text" value={campForm.title} onChange={(e) => setCampForm({ ...campForm, title: e.target.value })} placeholder="Campaign Title" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
              <input required type="text" value={campForm.badgeText} onChange={(e) => setCampForm({ ...campForm, badgeText: e.target.value })} placeholder="Badge (e.g. Q1 OFFER)" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
            <input required type="text" value={campForm.description} onChange={(e) => setCampForm({ ...campForm, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input required type="text" value={campForm.ctaLabel} onChange={(e) => setCampForm({ ...campForm, ctaLabel: e.target.value })} placeholder="Button Text" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
              <input required type="text" value={campForm.ctaHref} onChange={(e) => setCampForm({ ...campForm, ctaHref: e.target.value })} placeholder="/quote" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#1769D2] text-white font-bold">+ Save Campaign</button>
          </form>

          <div className="space-y-2 text-xs">
            {campaigns.map((c) => (
              <div key={String(c.id)} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#102B50]">{String(c.title)}</div>
                  <div className="text-[11px] text-[#202B38]/70">{c.active ? "Active on Top Banner" : "Paused"}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      postAction(
                        {
                          action: "upsert_campaign",
                          id: c.id,
                          title: c.title,
                          badgeText: c.badge_text,
                          description: c.description,
                          ctaLabel: c.cta_label,
                          ctaHref: c.cta_href,
                          discountPct: c.discount_pct,
                          active: !Boolean(c.active),
                        },
                        "Campaign toggled."
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#D4E4F7] font-bold text-[#1769D2]"
                  >
                    {c.active ? "Pause" : "Activate"}
                  </button>
                  <button type="button" onClick={() => postAction({ action: "delete_campaign", id: c.id }, "Deleted.")} className="p-1.5 text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="enterprise-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-[#102B50] flex items-center gap-2">
            <FilePlus2 className="w-4 h-4 text-[#1769D2]" />
            {lang === "tr" ? "Özel Sayfa Oluşturucu (/p/slug)" : lang === "ru" ? "Конструктор страниц (/p/slug)" : "Custom Page Builder (/p/slug)"}
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await postAction({ action: "upsert_custom_page", ...pageForm }, "Custom page published.");
              setPageForm({ id: undefined, slug: "", title: "", subtitle: "", heroImage: "/images/warehouse-distribution.jpg", bodyContent: "", ctaLabel: "Contact Dispatch", ctaHref: "/contact", showInNav: true, published: true });
            }}
            className="space-y-2.5 text-xs"
          >
            <div className="grid grid-cols-2 gap-2">
              <input required type="text" value={pageForm.slug} onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })} placeholder="slug (e.g. cold-storage)" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
              <input required type="text" value={pageForm.title} onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })} placeholder="Page Title" className="px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            </div>
            <input required type="text" value={pageForm.subtitle} onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })} placeholder="Hero Subtitle" className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <textarea required rows={3} value={pageForm.bodyContent} onChange={(e) => setPageForm({ ...pageForm, bodyContent: e.target.value })} placeholder="Page body content..." className="w-full px-3 py-2 rounded-xl border border-[#D4E4F7]" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#102B50] text-white font-bold">+ Publish Custom Page</button>
          </form>

          <div className="space-y-2 text-xs">
            {customPages.map((p) => (
              <div key={String(p.id)} className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#102B50]">{String(p.title)}</div>
                  <div className="text-[11px] font-mono text-[#1769D2]">/p/{String(p.slug)}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <a href={`/p/${String(p.slug)}`} target="_blank" rel="noreferrer" className="p-1.5 text-[#1769D2] hover:bg-white rounded-lg">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button type="button" onClick={() => postAction({ action: "delete_custom_page", id: p.id }, "Page deleted.")} className="p-1.5 text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
