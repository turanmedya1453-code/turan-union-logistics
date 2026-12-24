export const DEFAULT_BRAND_LOGO = "/images/turan-union-logo.jpg";

export const DEFAULT_BRAND_ASSETS = {
  introLogoUrl: DEFAULT_BRAND_LOGO,
  navbarLogoUrl: DEFAULT_BRAND_LOGO,
  footerLogoUrl: DEFAULT_BRAND_LOGO,
  maintenanceLogoUrl: DEFAULT_BRAND_LOGO,
  corridorTruckLogoUrl: DEFAULT_BRAND_LOGO,
  adminPortalLogoUrl: DEFAULT_BRAND_LOGO,
  customerPortalLogoUrl: DEFAULT_BRAND_LOGO,
  driverPortalLogoUrl: DEFAULT_BRAND_LOGO,
  pdfLogoUrl: DEFAULT_BRAND_LOGO,
  faviconUrl: DEFAULT_BRAND_LOGO,
  fleetDryVanImage: "/images/hero-semi-truck.jpg",
  fleetReeferImage: "/images/reefer-cold-chain.jpg",
  fleetFlatbedImage: "/images/cross-border-corridor.jpg",
  fleetBoxTruckImage: "/images/last-mile-delivery.jpg",
  terminalImage: "/images/fleet-terminal.jpg",
  warehouseImage: "/images/warehouse-distribution.jpg",
};

export type BrandAssetsConfig = typeof DEFAULT_BRAND_ASSETS;

export const DEFAULT_SITE_CONFIG = {
  brandName: "TURAN UNION",
  brandSubtitle: "Logistics Inc.",
  logoUrl: DEFAULT_BRAND_LOGO,
  brandAssets: { ...DEFAULT_BRAND_ASSETS },
  colors: {
    navyPrimary: "#102B50",
    blueSecondary: "#1769D2",
    blueAccent: "#45A5FF",
    bgSoft: "#F4F8FC",
  },
  hero: {
    badge: "ENTERPRISE FREIGHT & SUPPLY CHAIN PLATFORM",
    headline: "Moving Your Business Forward.",
    subheadline: "Reliable Freight. Intelligent Logistics. Global Connections.",
    heroImage: "/images/hero-semi-truck.jpg",
    primaryCtaLabel: "Get a Free Quote",
    primaryCtaHref: "/quote",
    secondaryCtaLabel: "Track Your Shipment",
    secondaryCtaHref: "/tracking",
  },
  contact: {
    hqAddress: "1912 Columbia Pike Apt 3, Arlington, VA 22204",
    phone: "+1 (571) 622-6216",
    email: "Turanunion.logisticsinc@gmail.com",
    utilityNotice: "24/7 North American & Cross-Border Dispatch Desk",
  },
  sections: {
    showCounters: true,
    showTruckAnimation: true,
    showAdvantages: true,
    showServices: true,
    showTrust: true,
    showFaq: true,
    showCtaBanner: true,
  },
  navItems: [
    { id: "home", label: "Home", href: "/", visible: true },
    { id: "about", label: "About Us", href: "/about", visible: true },
    { id: "services", label: "Our Services", href: "/services", visible: true },
    { id: "tracking", label: "Shipment Tracking", href: "/tracking", visible: true },
    { id: "quote", label: "Get a Quote", href: "/quote", visible: true },
    { id: "fleet", label: "Fleet", href: "/fleet", visible: true },
    { id: "trucks_for_sale", label: "Trucks for Sale", href: "/trucks-for-sale", visible: true },
    { id: "careers", label: "Driver Careers", href: "/careers", visible: true },
    { id: "blog", label: "Logistics News", href: "/blog", visible: true },
    { id: "contact", label: "Contact", href: "/contact", visible: true },
  ],
};

export type SiteConfigType = typeof DEFAULT_SITE_CONFIG;

export function sanitizeBrandAssetUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length > 500) return fallback;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:")) {
    return fallback;
  }
  if (
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("/api/brand-assets/") ||
    trimmed.startsWith("/api/uploads/trucks/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return fallback;
}

export function mergeSiteConfig(raw: unknown): SiteConfigType {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawColors = obj.colors && typeof obj.colors === "object" ? (obj.colors as Record<string, unknown>) : {};
  const rawHero = obj.hero && typeof obj.hero === "object" ? (obj.hero as Record<string, unknown>) : {};
  const rawContact = obj.contact && typeof obj.contact === "object" ? (obj.contact as Record<string, unknown>) : {};
  const rawSections = obj.sections && typeof obj.sections === "object" ? (obj.sections as Record<string, unknown>) : {};
  const rawBrand = obj.brandAssets && typeof obj.brandAssets === "object" ? (obj.brandAssets as Record<string, unknown>) : {};

  const legacyLogo =
    typeof obj.logoUrl === "string" && obj.logoUrl.trim()
      ? sanitizeBrandAssetUrl(obj.logoUrl, DEFAULT_BRAND_LOGO)
      : DEFAULT_BRAND_LOGO;

  const mergedBrandAssets: BrandAssetsConfig = {
    introLogoUrl: sanitizeBrandAssetUrl(rawBrand.introLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    navbarLogoUrl: sanitizeBrandAssetUrl(rawBrand.navbarLogoUrl ?? obj.logoUrl ?? legacyLogo, legacyLogo),
    footerLogoUrl: sanitizeBrandAssetUrl(rawBrand.footerLogoUrl ?? obj.logoUrl ?? legacyLogo, legacyLogo),
    maintenanceLogoUrl: sanitizeBrandAssetUrl(rawBrand.maintenanceLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    corridorTruckLogoUrl: sanitizeBrandAssetUrl(rawBrand.corridorTruckLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    adminPortalLogoUrl: sanitizeBrandAssetUrl(rawBrand.adminPortalLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    customerPortalLogoUrl: sanitizeBrandAssetUrl(rawBrand.customerPortalLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    driverPortalLogoUrl: sanitizeBrandAssetUrl(rawBrand.driverPortalLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    pdfLogoUrl: sanitizeBrandAssetUrl(rawBrand.pdfLogoUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    faviconUrl: sanitizeBrandAssetUrl(rawBrand.faviconUrl ?? legacyLogo, legacyLogo) || legacyLogo,
    fleetDryVanImage:
      sanitizeBrandAssetUrl(rawBrand.fleetDryVanImage, DEFAULT_BRAND_ASSETS.fleetDryVanImage) ||
      DEFAULT_BRAND_ASSETS.fleetDryVanImage,
    fleetReeferImage:
      sanitizeBrandAssetUrl(rawBrand.fleetReeferImage, DEFAULT_BRAND_ASSETS.fleetReeferImage) ||
      DEFAULT_BRAND_ASSETS.fleetReeferImage,
    fleetFlatbedImage:
      sanitizeBrandAssetUrl(rawBrand.fleetFlatbedImage, DEFAULT_BRAND_ASSETS.fleetFlatbedImage) ||
      DEFAULT_BRAND_ASSETS.fleetFlatbedImage,
    fleetBoxTruckImage:
      sanitizeBrandAssetUrl(rawBrand.fleetBoxTruckImage, DEFAULT_BRAND_ASSETS.fleetBoxTruckImage) ||
      DEFAULT_BRAND_ASSETS.fleetBoxTruckImage,
    terminalImage:
      sanitizeBrandAssetUrl(rawBrand.terminalImage, DEFAULT_BRAND_ASSETS.terminalImage) ||
      DEFAULT_BRAND_ASSETS.terminalImage,
    warehouseImage:
      sanitizeBrandAssetUrl(rawBrand.warehouseImage, DEFAULT_BRAND_ASSETS.warehouseImage) ||
      DEFAULT_BRAND_ASSETS.warehouseImage,
  };

  return {
    brandName: typeof obj.brandName === "string" && obj.brandName.trim() ? obj.brandName : DEFAULT_SITE_CONFIG.brandName,
    brandSubtitle:
      typeof obj.brandSubtitle === "string" && obj.brandSubtitle.trim()
        ? obj.brandSubtitle
        : DEFAULT_SITE_CONFIG.brandSubtitle,
    logoUrl: legacyLogo,
    brandAssets: mergedBrandAssets,
    colors: {
      navyPrimary: typeof rawColors.navyPrimary === "string" ? rawColors.navyPrimary : DEFAULT_SITE_CONFIG.colors.navyPrimary,
      blueSecondary: typeof rawColors.blueSecondary === "string" ? rawColors.blueSecondary : DEFAULT_SITE_CONFIG.colors.blueSecondary,
      blueAccent: typeof rawColors.blueAccent === "string" ? rawColors.blueAccent : DEFAULT_SITE_CONFIG.colors.blueAccent,
      bgSoft: typeof rawColors.bgSoft === "string" ? rawColors.bgSoft : DEFAULT_SITE_CONFIG.colors.bgSoft,
    },
    hero: {
      badge: typeof rawHero.badge === "string" ? rawHero.badge : DEFAULT_SITE_CONFIG.hero.badge,
      headline: typeof rawHero.headline === "string" ? rawHero.headline : DEFAULT_SITE_CONFIG.hero.headline,
      subheadline: typeof rawHero.subheadline === "string" ? rawHero.subheadline : DEFAULT_SITE_CONFIG.hero.subheadline,
      heroImage:
        sanitizeBrandAssetUrl(rawHero.heroImage, DEFAULT_SITE_CONFIG.hero.heroImage) ||
        DEFAULT_SITE_CONFIG.hero.heroImage,
      primaryCtaLabel: typeof rawHero.primaryCtaLabel === "string" ? rawHero.primaryCtaLabel : DEFAULT_SITE_CONFIG.hero.primaryCtaLabel,
      primaryCtaHref: typeof rawHero.primaryCtaHref === "string" ? rawHero.primaryCtaHref : DEFAULT_SITE_CONFIG.hero.primaryCtaHref,
      secondaryCtaLabel: typeof rawHero.secondaryCtaLabel === "string" ? rawHero.secondaryCtaLabel : DEFAULT_SITE_CONFIG.hero.secondaryCtaLabel,
      secondaryCtaHref: typeof rawHero.secondaryCtaHref === "string" ? rawHero.secondaryCtaHref : DEFAULT_SITE_CONFIG.hero.secondaryCtaHref,
    },
    contact: {
      hqAddress: typeof rawContact.hqAddress === "string" ? rawContact.hqAddress : DEFAULT_SITE_CONFIG.contact.hqAddress,
      phone: typeof rawContact.phone === "string" ? rawContact.phone : DEFAULT_SITE_CONFIG.contact.phone,
      email: typeof rawContact.email === "string" ? rawContact.email : DEFAULT_SITE_CONFIG.contact.email,
      utilityNotice: typeof rawContact.utilityNotice === "string" ? rawContact.utilityNotice : DEFAULT_SITE_CONFIG.contact.utilityNotice,
    },
    sections: {
      showCounters: typeof rawSections.showCounters === "boolean" ? rawSections.showCounters : DEFAULT_SITE_CONFIG.sections.showCounters,
      showTruckAnimation: typeof rawSections.showTruckAnimation === "boolean" ? rawSections.showTruckAnimation : DEFAULT_SITE_CONFIG.sections.showTruckAnimation,
      showAdvantages: typeof rawSections.showAdvantages === "boolean" ? rawSections.showAdvantages : DEFAULT_SITE_CONFIG.sections.showAdvantages,
      showServices: typeof rawSections.showServices === "boolean" ? rawSections.showServices : DEFAULT_SITE_CONFIG.sections.showServices,
      showTrust: typeof rawSections.showTrust === "boolean" ? rawSections.showTrust : DEFAULT_SITE_CONFIG.sections.showTrust,
      showFaq: typeof rawSections.showFaq === "boolean" ? rawSections.showFaq : DEFAULT_SITE_CONFIG.sections.showFaq,
      showCtaBanner: typeof rawSections.showCtaBanner === "boolean" ? rawSections.showCtaBanner : DEFAULT_SITE_CONFIG.sections.showCtaBanner,
    },
    navItems: Array.isArray(obj.navItems) ? (obj.navItems as SiteConfigType["navItems"]) : DEFAULT_SITE_CONFIG.navItems,
  };
}
