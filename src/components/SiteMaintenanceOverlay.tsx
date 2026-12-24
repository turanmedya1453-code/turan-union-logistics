"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Wrench, Phone, Mail, MapPin, RefreshCw } from "lucide-react";
import { useFeatureControls } from "@/components/FeatureControlProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { DEFAULT_SITE_MAINTENANCE_MESSAGE } from "@/lib/feature-controls-defaults";

/**
 * Full-screen branded Maintenance / Site Update Screen.
 * Activates in real time when Super Admin toggles `site_maintenance_mode` ON.
 * Never blocks `/ops/*` so administrators keep full access to disable maintenance mode anytime.
 */
export default function SiteMaintenanceOverlay() {
  const pathname = usePathname() || "/";
  const { getControl, refreshControls } = useFeatureControls();
  const { siteConfig } = useSiteConfig();
  const ctrl = getControl("site_maintenance_mode");
  const maintenanceLogo =
    siteConfig.brandAssets?.maintenanceLogoUrl || siteConfig.logoUrl || "/images/turan-union-logo.jpg";

  const isAdminRoute = pathname.startsWith("/ops/");
  const isMaintenanceActive = !isAdminRoute && Boolean(ctrl?.is_enabled);

  useEffect(() => {
    if (!isMaintenanceActive) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMaintenanceActive]);

  if (!isMaintenanceActive) return null;

  const message =
    ctrl?.maintenance_message && ctrl.maintenance_message.trim().length > 0
      ? ctrl.maintenance_message
      : DEFAULT_SITE_MAINTENANCE_MESSAGE;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Website Update in Progress"
      className="fixed inset-0 z-[200] bg-white overflow-y-auto flex items-center justify-center p-5 sm:p-8"
    >
      <div className="enterprise-card rounded-3xl max-w-2xl w-full bg-white border border-[#DCE8F5] p-7 sm:p-10 text-center space-y-6 shadow-2xl">
        {/* Brand Logo Porcelain Plaque */}
        <div className="flex justify-center">
          <div className="tu-logo-plaque inline-flex items-center justify-center px-6 py-4 rounded-2xl bg-white border border-[#DCE8F5] shadow-md">
            <img
              src={maintenanceLogo}
              alt={siteConfig.brandName || "Turan Union Logistics Inc"}
              className="tu-brand-logo-img h-16 sm:h-20 w-auto object-contain"
            />
          </div>
        </div>

        {/* Animated Live Update Pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <Wrench className="w-3.5 h-3.5" />
            SITE UPDATE IN PROGRESS
          </div>
        </div>

        {/* Main English Headline & Admin Custom Message */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#102B50] tracking-tight leading-tight">
            The Website Is Currently Being Updated
          </h1>
          <p className="text-sm sm:text-base text-[#202B38]/80 max-w-xl mx-auto leading-relaxed font-medium">
            {message}
          </p>
        </div>

        {/* Refresh Check Button */}
        <div>
          <button
            type="button"
            onClick={() => void refreshControls()}
            className="btn-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-xl blue-accent-gradient text-white text-xs font-bold shadow-md"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Check Status
          </button>
        </div>

        {/* Official 24/7 Dispatch Contact Card */}
        <div className="pt-5 border-t border-[#E2ECF7] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-left">
          <a
            href="tel:+15716226216"
            className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center gap-2.5 hover:border-[#1769D2]"
          >
            <Phone className="w-4 h-4 text-[#1769D2] shrink-0" />
            <div>
              <div className="text-[10px] font-bold uppercase text-[#202B38]/55">24/7 Dispatch</div>
              <div className="font-extrabold text-[#102B50]">+1 (571) 622-6216</div>
            </div>
          </a>
          <a
            href="mailto:Turanunion.logisticsinc@gmail.com"
            className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center gap-2.5 hover:border-[#1769D2]"
          >
            <Mail className="w-4 h-4 text-[#1769D2] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase text-[#202B38]/55">Email Desk</div>
              <div className="font-extrabold text-[#102B50] truncate">Turanunion.logisticsinc@gmail.com</div>
            </div>
          </a>
          <div className="p-3 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#1769D2] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase text-[#202B38]/55">Headquarters</div>
              <div className="font-extrabold text-[#102B50] truncate">Arlington, VA 22204</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
