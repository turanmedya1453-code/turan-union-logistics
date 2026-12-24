"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X, Truck, ShieldCheck, Lock, Wrench } from "lucide-react";
import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { ThemeSwitcher } from "@/components/ThemeProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { FeatureGate, useFeatureControls } from "@/components/FeatureControlProvider";
import { DEFAULT_MAINTENANCE_MESSAGE, resolveControlKeyForNavHref } from "@/lib/feature-controls-defaults";

export default function Navbar() {
  const pathname = usePathname();
  const { tr } = useLanguage();
  const { siteConfig, services, customPages } = useSiteConfig();
  const { getControl, isEnabled } = useFeatureControls();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [disabledBannerKey, setDisabledBannerKey] = useState<string | null>(null);

  useEffect(() => {
    if (disabledBannerKey && isEnabled(disabledBannerKey)) {
      setDisabledBannerKey(null);
    }
  }, [disabledBannerKey, isEnabled]);

  if (pathname?.startsWith("/ops/")) {
    return null;
  }

  const visibleNav = (siteConfig.navItems || []).filter((n) => n.visible !== false);
  const navCustomPages = customPages.filter((p) => p.show_in_nav === 1);
  const activeBannerCtrl = disabledBannerKey ? getControl(disabledBannerKey) : null;

  return (
    <header className="sticky top-0 z-40 bg-white/98 border-b border-[#E2ECF7]">
      {/* Subtle Top Enterprise Utility Bar */}
      <div className="bg-[#F4F8FC] border-b border-[#E2ECF7] hidden md:block">
        <div className="max-w-7xl mx-auto px-6 py-1 flex items-center justify-between text-[11px] text-[#202B38]/80">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#102B50]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1769D2]" />
              {tr(siteConfig.contact.utilityNotice)}
            </span>
            <span className="font-mono text-[#202B38]/70">{siteConfig.contact.phone}</span>
          </div>
          <div className="flex items-center gap-3.5">
            {isEnabled("nav_contact") ? (
              <Link href="/contact" className="hover:text-[#1769D2] font-medium transition-colors">
                {tr("Contact Desk")}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setDisabledBannerKey("nav_contact")}
                className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold cursor-not-allowed"
                title={getControl("nav_contact")?.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
              >
                <Lock className="w-3 h-3" /> {tr("Contact Desk")}
              </button>
            )}
            <LanguageSwitcher compact />
            <ThemeSwitcher />
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[3.85rem] py-1.5 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 group min-w-0">
          {(siteConfig.brandAssets ? siteConfig.brandAssets.navbarLogoUrl : siteConfig.logoUrl) ? (
            <img
              src={siteConfig.brandAssets ? siteConfig.brandAssets.navbarLogoUrl : siteConfig.logoUrl}
              alt={siteConfig.brandName}
              className="tu-brand-logo-img h-10 sm:h-12 w-auto max-w-[185px] sm:max-w-[225px] object-contain rounded-xl bg-white px-2 py-1 border border-[#E2ECF7] transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl blue-accent-gradient flex items-center justify-center shadow-sm group-hover:scale-[1.03] transition-transform shrink-0">
                <Truck className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight min-w-0">
                <div className="text-[15px] sm:text-[17px] font-bold tracking-tight truncate" style={{ color: siteConfig.colors.navyPrimary }}>
                  {siteConfig.brandName}
                </div>
                <div className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] truncate" style={{ color: siteConfig.colors.blueSecondary }}>
                  {tr(siteConfig.brandSubtitle)}
                </div>
              </div>
            </>
          )}
        </Link>

        <nav className="hidden xl:flex items-center gap-0.5">
          {visibleNav.map((item) => {
            const ctrlKey = resolveControlKeyForNavHref(item.href);
            const ctrl = getControl(ctrlKey);
            const enabled = !ctrl || ctrl.is_enabled;

            if (!enabled) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDisabledBannerKey(ctrlKey)}
                  title={ctrl?.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
                  aria-disabled="true"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap bg-amber-50/90 text-amber-800 border border-amber-200/80 cursor-not-allowed opacity-90"
                >
                  <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                  {tr(item.label)}
                </button>
              );
            }

            if (item.href === "/services") {
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => setServicesOpen(true)}
                  onMouseLeave={() => setServicesOpen(false)}
                >
                  <Link
                    href="/services"
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                      pathname?.startsWith("/services")
                        ? "text-[#1769D2] bg-[#F4F8FC]"
                        : "text-[#202B38] hover:text-[#1769D2] hover:bg-[#F4F8FC]"
                    }`}
                  >
                    {tr(item.label)}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </Link>
                  {servicesOpen && (
                    <div className="absolute left-0 top-full pt-2 w-[560px] z-50 animate-dropdown-in">
                      <div className="bg-white border border-[#E2ECF7] rounded-2xl shadow-xl p-4 grid grid-cols-2 gap-2">
                        {services.map((svc) => (
                          <Link
                            key={svc.slug}
                            href={`/services/${svc.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="p-2.5 rounded-xl hover:bg-[#F4F8FC] transition-colors group"
                          >
                            <div className="text-sm font-semibold text-[#102B50] group-hover:text-[#1769D2]">
                              {tr(svc.title)}
                            </div>
                            <div className="text-xs text-[#202B38]/70 line-clamp-1 mt-0.5">{tr(svc.tagline)}</div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                  pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href))
                    ? "text-[#1769D2] bg-[#EAF3FD] font-semibold"
                    : "text-[#202B38] hover:text-[#1769D2] hover:bg-[#F4F8FC]"
                }`}
              >
                {tr(item.label)}
              </Link>
            );
          })}

          {navCustomPages.map((cp) => (
            <Link
              key={cp.slug}
              href={`/p/${cp.slug}`}
              className={`px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                pathname === `/p/${cp.slug}` ? "text-[#1769D2] bg-[#F4F8FC]" : "text-[#202B38] hover:text-[#1769D2] hover:bg-[#F4F8FC]"
              }`}
            >
              {cp.title}
            </Link>
          ))}
        </nav>

        <div className="hidden xl:flex items-center gap-2 shrink-0">
          <FeatureGate controlKey="btn_track_load_nav" variant="compact">
            <Link
              href={siteConfig.hero.secondaryCtaHref || "/tracking"}
              className="px-3 py-2 text-xs font-semibold text-[#102B50] border border-[#CBDDF2] rounded-xl hover:bg-[#F4F8FC] transition-colors whitespace-nowrap"
            >
              {tr("Track Load")}
            </Link>
          </FeatureGate>
          <FeatureGate controlKey="nav_quote" variant="compact">
            <Link
              href={siteConfig.hero.primaryCtaHref || "/quote"}
              className="btn-shimmer px-3.5 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition-colors whitespace-nowrap"
              style={{ backgroundColor: siteConfig.colors.blueSecondary }}
            >
              {tr(siteConfig.hero.primaryCtaLabel)}
            </Link>
          </FeatureGate>
        </div>

        <div className="flex xl:hidden items-center gap-1.5 shrink-0">
          <ThemeSwitcher compact />
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl border border-[#E2ECF7] text-[#102B50] hover:bg-[#F4F8FC]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Live Maintenance Alert Strip When Any Disabled Menu Item Clicked */}
      {activeBannerCtrl && !activeBannerCtrl.is_enabled && (
        <div className="bg-amber-50 border-t border-amber-200 px-4 py-2.5 text-xs font-bold text-amber-900 flex items-center justify-center gap-2.5 animate-dropdown-in text-center flex-wrap">
          <Wrench className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="break-words">
            <strong className="text-[#102B50] mr-1">{activeBannerCtrl.label}:</strong>
            {activeBannerCtrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
          </span>
          <button
            type="button"
            onClick={() => setDisabledBannerKey(null)}
            className="p-1 rounded-lg hover:bg-amber-100 text-amber-800"
            aria-label="Close notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-[#E2ECF7] px-4 py-4 space-y-2 max-h-[82vh] overflow-y-auto">
          {visibleNav.map((item) => {
            const ctrlKey = resolveControlKeyForNavHref(item.href);
            const ctrl = getControl(ctrlKey);
            if (ctrl && !ctrl.is_enabled) {
              return (
                <div
                  key={item.id}
                  className="px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1 cursor-not-allowed"
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    {tr(item.label)}
                  </div>
                  <div className="text-[11px] font-medium">
                    {ctrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
                  </div>
                </div>
              );
            }
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-[#102B50] hover:bg-[#F4F8FC]"
              >
                {tr(item.label)}
              </Link>
            );
          })}
          {navCustomPages.map((cp) => (
            <Link
              key={cp.slug}
              href={`/p/${cp.slug}`}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-[#1769D2] hover:bg-[#F4F8FC]"
            >
              {cp.title}
            </Link>
          ))}
          <FeatureGate controlKey="nav_quote">
            <Link
              href={siteConfig.hero.primaryCtaHref || "/quote"}
              onClick={() => setMobileOpen(false)}
              className="block text-center py-2.5 rounded-xl bg-[#1769D2] text-white text-sm font-semibold"
            >
              {tr(siteConfig.hero.primaryCtaLabel)}
            </Link>
          </FeatureGate>
        </div>
      )}
    </header>
  );
}
