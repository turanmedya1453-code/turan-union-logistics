"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Truck, Mail, Phone, MapPin, ShieldCheck, Lock } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { DEFAULT_MAINTENANCE_MESSAGE } from "@/lib/feature-controls-defaults";

export default function Footer() {
  const pathname = usePathname();
  const { tr } = useLanguage();
  const { siteConfig, services, customPages } = useSiteConfig();
  const { getControl } = useFeatureControls();

  if (pathname?.startsWith("/ops/")) {
    return null;
  }

  const renderManagedLink = (href: string, label: string, controlKey: string, extraClass = "") => {
    const ctrl = getControl(controlKey);
    if (ctrl && !ctrl.is_enabled) {
      return (
        <div className="text-xs text-amber-800 bg-amber-50/90 border border-amber-200 rounded-lg px-2.5 py-1.5 space-y-0.5 cursor-not-allowed">
          <div className="font-bold flex items-center gap-1">
            <Lock className="w-3 h-3 text-amber-600 shrink-0" />
            <span>{label}</span>
          </div>
          <div className="text-[11px]">{ctrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}</div>
        </div>
      );
    }
    return (
      <Link href={href} className={`hover:text-[#1769D2] transition-colors ${extraClass}`}>
        {label}
      </Link>
    );
  };

  return (
    <footer className="bg-[#F4F8FC] border-t border-[#E2ECF7] text-[#202B38]">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              {(siteConfig.brandAssets ? siteConfig.brandAssets.footerLogoUrl : siteConfig.logoUrl) ? (
                <img
                  src={siteConfig.brandAssets ? siteConfig.brandAssets.footerLogoUrl : siteConfig.logoUrl}
                  alt={siteConfig.brandName}
                  className="tu-brand-logo-img h-12 sm:h-14 w-auto max-w-[230px] object-contain rounded-xl bg-white px-2.5 py-1.5 border border-[#E2ECF7] shadow-xs"
                />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl blue-accent-gradient flex items-center justify-center shadow-sm">
                    <Truck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-[#102B50]">{siteConfig.brandName}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1769D2]">
                      {tr(siteConfig.brandSubtitle)}
                    </div>
                  </div>
                </>
              )}
            </div>
            <p className="text-sm text-[#202B38]/75 leading-relaxed mb-4">
              {tr("Enterprise US domestic freight transportation, interstate fleet coordination, and real-time logistics intelligence built on safety, transparency, and operational precision.")}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E2ECF7] text-xs font-medium text-[#102B50]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1769D2]" />
              {tr("Authority & DOT Profile Placeholder Ready")}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#102B50] uppercase tracking-wider mb-4">{tr("Freight Services")}</h4>
            {(() => {
              const svcCtrl = getControl("nav_services");
              if (svcCtrl && !svcCtrl.is_enabled) {
                return (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                    {svcCtrl.maintenance_message || DEFAULT_MAINTENANCE_MESSAGE}
                  </div>
                );
              }
              return (
                <ul className="space-y-2.5 text-sm">
                  {services.slice(0, 8).map((s) => (
                    <li key={s.slug}>
                      <Link href={`/services/${s.slug}`} className="hover:text-[#1769D2] transition-colors">
                        {tr(s.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#102B50] uppercase tracking-wider mb-4">{tr("Platform & Portals")}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>{renderManagedLink("/tracking", tr("Shipment Tracking & Route Map"), "nav_tracking")}</li>
              <li>{renderManagedLink("/quote", tr("Smart Freight Calculator & PDF Quote"), "nav_quote")}</li>
              <li>{renderManagedLink("/fleet", tr("Modern Fleet & Equipment"), "nav_fleet")}</li>
              <li>{renderManagedLink("/trucks-for-sale", tr("Trucks for Sale"), "nav_trucks_for_sale", "font-semibold text-[#1769D2]")}</li>
              <li>{renderManagedLink("/careers", tr("Driver Careers (CDL-A)"), "nav_careers")}</li>
              <li>{renderManagedLink("/blog", tr("Logistics News & Insights"), "nav_blog")}</li>
              <li>{renderManagedLink("/about", tr("About Us"), "nav_about")}</li>
              {customPages.map((cp) => (
                <li key={cp.slug}>
                  <Link href={`/p/${cp.slug}`} className="hover:text-[#1769D2] transition-colors font-medium text-[#1769D2]">
                    {cp.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#102B50] uppercase tracking-wider mb-4">{tr("Operations & Legal")}</h4>
            <ul className="space-y-3 text-sm text-[#202B38]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#1769D2] shrink-0 mt-0.5" />
                <span>{tr(siteConfig.contact.hqAddress)}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#1769D2] shrink-0" />
                <a href={`tel:${siteConfig.contact.phone.replace(/[^+\d]/g, "")}`} className="hover:text-[#1769D2] transition-colors">
                  {siteConfig.contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#1769D2] shrink-0" />
                <a href={`mailto:${siteConfig.contact.email}`} className="hover:text-[#1769D2] transition-colors break-all">
                  {siteConfig.contact.email}
                </a>
              </li>
            </ul>
            <div className="mt-6 pt-4 border-t border-[#E2ECF7] flex flex-wrap gap-4 text-xs font-medium">
              <Link href="/privacy-policy" className="hover:text-[#1769D2]">{tr("Privacy Policy")}</Link>
              <Link href="/terms" className="hover:text-[#1769D2]">{tr("Terms & Conditions")}</Link>
              {renderManagedLink("/contact", tr("Contact Desk"), "nav_contact")}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#DCE8F5] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#202B38]/65">
          <p>© {new Date().getFullYear()} {siteConfig.brandName}. {tr("Turan Union Logistics. All rights reserved.")}</p>
        </div>
      </div>
    </footer>
  );
}
