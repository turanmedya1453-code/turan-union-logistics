"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DEFAULT_SITE_CONFIG, mergeSiteConfig, type SiteConfigType } from "@/lib/seed-defaults";
import { SERVICES_CATALOG, type ServiceItem } from "@/lib/services-data";

export type { SiteConfigType };

export interface CampaignItem {
  id: number;
  title: string;
  badge_text: string;
  description: string;
  cta_label: string;
  cta_href: string;
  discount_pct: number;
  active: number;
}

export interface CustomPageSummary {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  hero_image: string;
  show_in_nav: number;
}

interface SiteContextValue {
  siteConfig: SiteConfigType;
  services: ServiceItem[];
  campaigns: CampaignItem[];
  customPages: CustomPageSummary[];
  refreshSiteConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteContextValue>({
  siteConfig: DEFAULT_SITE_CONFIG,
  services: SERVICES_CATALOG,
  campaigns: [],
  customPages: [],
  refreshSiteConfig: async () => {},
});

function applyThemeVars(colors: SiteConfigType["colors"]) {
  if (typeof document === "undefined") return;
  const root = document.documentElement.style;
  if (colors.navyPrimary) root.setProperty("--navy-primary", colors.navyPrimary);
  if (colors.blueSecondary) root.setProperty("--blue-secondary", colors.blueSecondary);
  if (colors.blueAccent) root.setProperty("--blue-accent", colors.blueAccent);
  if (colors.bgSoft) root.setProperty("--bg-soft", colors.bgSoft);
}

export function SiteConfigProvider({
  children,
  initialSiteConfig,
}: {
  children: React.ReactNode;
  initialSiteConfig?: SiteConfigType;
}) {
  const [siteConfig, setSiteConfig] = useState<SiteConfigType>(() =>
    initialSiteConfig ? mergeSiteConfig(initialSiteConfig) : DEFAULT_SITE_CONFIG
  );
  const [services, setServices] = useState<ServiceItem[]>(SERVICES_CATALOG);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [customPages, setCustomPages] = useState<CustomPageSummary[]>([]);

  async function refreshSiteConfig() {
    try {
      const res = await fetch("/api/site-config", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        siteConfig?: SiteConfigType;
        services?: ServiceItem[];
        campaigns?: CampaignItem[];
        customPages?: CustomPageSummary[];
      };
      if (data.siteConfig) {
        const merged = mergeSiteConfig(data.siteConfig);
        setSiteConfig(merged);
        applyThemeVars(merged.colors);
      }
      if (data.services && data.services.length > 0) setServices(data.services);
      if (data.campaigns) setCampaigns(data.campaigns);
      if (data.customPages) setCustomPages(data.customPages);
    } catch {
      // non-fatal
    }
  }

  useEffect(() => {
    refreshSiteConfig();
  }, []);

  return (
    <SiteConfigContext.Provider value={{ siteConfig, services, campaigns, customPages, refreshSiteConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
