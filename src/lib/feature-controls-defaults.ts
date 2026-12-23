export const DEFAULT_MAINTENANCE_MESSAGE =
  "Bu alan üzerinde güncellemeler devam etmektedir. Lütfen daha sonra tekrar deneyiniz.";

export const DEFAULT_SITE_MAINTENANCE_MESSAGE =
  "Website update is currently in progress. We are upgrading our platform to serve you better and will be back online shortly.";

export type FeatureCategory = "navigation" | "hero" | "services" | "tools";

export interface FeatureControlItem {
  control_key: string;
  label: string;
  category: FeatureCategory;
  description: string;
  route_path: string | null;
  is_enabled: boolean;
  maintenance_message: string;
  sort_order: number;
  updated_by: string | null;
  updated_at: string;
}

export interface FeatureControlSeedDef {
  control_key: string;
  label: string;
  category: FeatureCategory;
  description: string;
  route_path: string | null;
  sort_order: number;
  default_enabled?: boolean;
  default_maintenance_message?: string;
}

/**
 * Centralized Button & Feature Registry (client & server safe).
 * Any newly added site button can be registered here or via the Super Admin UI
 * and automatically gets persistent ON/OFF toggle + live maintenance messaging.
 */
export const DEFAULT_FEATURE_CONTROLS: FeatureControlSeedDef[] = [
  {
    control_key: "site_maintenance_mode",
    label: "Global Site Update Mode (Tüm Site Güncelleme / Bakım Modu)",
    category: "tools",
    description: "Açıldığında tüm ziyaretçilere şirket logosu ile birlikte sitenin şu anda güncellendiği bilgisini gösterir (Admin Paneli her zaman açık kalır).",
    route_path: "/",
    sort_order: 5,
    default_enabled: false,
    default_maintenance_message: DEFAULT_SITE_MAINTENANCE_MESSAGE,
  },
  // 1. Navigation & Menu Buttons
  {
    control_key: "nav_home",
    label: "Home (Ana Sayfa Butonu)",
    category: "navigation",
    description: "Ana menü ve mobil menüdeki Ana Sayfa yönlendirme butonu.",
    route_path: "/",
    sort_order: 10,
  },
  {
    control_key: "nav_about",
    label: "About Us (Hakkımızda)",
    category: "navigation",
    description: "Kurumsal hakkımızda menü butonu ve /about sayfası.",
    route_path: "/about",
    sort_order: 20,
  },
  {
    control_key: "nav_services",
    label: "Our Services (Hizmetlerimiz)",
    category: "navigation",
    description: "Hizmetlerimiz ana menü, açılır mega menü ve /services sayfaları.",
    route_path: "/services",
    sort_order: 30,
  },
  {
    control_key: "nav_tracking",
    label: "Shipment Tracking (Kargo Takip)",
    category: "navigation",
    description: "Kargo Takip menü butonu, footer bağlantısı ve /tracking sayfası.",
    route_path: "/tracking",
    sort_order: 40,
  },
  {
    control_key: "nav_quote",
    label: "Get a Free Quote (Teklif Al / Hesapla)",
    category: "navigation",
    description: "Ücretsiz Teklif Al / Navlun Hesapla butonları (menü, hero, banner) ve /quote sayfası.",
    route_path: "/quote",
    sort_order: 50,
  },
  {
    control_key: "nav_fleet",
    label: "Fleet (Filo)",
    category: "navigation",
    description: "Filo menü butonu ve /fleet ekipman vitrini.",
    route_path: "/fleet",
    sort_order: 60,
  },
  {
    control_key: "nav_trucks_for_sale",
    label: "Trucks for Sale (Satılık Trucklar)",
    category: "navigation",
    description: "Satılık Trucklar menü butonu, ilan kartları ve /trucks-for-sale vitrini.",
    route_path: "/trucks-for-sale",
    sort_order: 70,
  },
  {
    control_key: "nav_careers",
    label: "Driver Careers (Sürücü Kariyeri)",
    category: "navigation",
    description: "Sürücü Kariyeri menü butonu ve /careers başvuru portalı.",
    route_path: "/careers",
    sort_order: 80,
  },
  {
    control_key: "nav_blog",
    label: "Logistics News (Lojistik Haberleri)",
    category: "navigation",
    description: "Logistics News menü butonu, blog kartları ve /blog makaleleri.",
    route_path: "/blog",
    sort_order: 90,
  },
  {
    control_key: "nav_contact",
    label: "Contact / Contact Desk (İletişim)",
    category: "navigation",
    description: "İletişim menü butonu, üst bar Contact Desk linki ve /contact sayfası.",
    route_path: "/contact",
    sort_order: 100,
  },
  {
    control_key: "btn_track_load_nav",
    label: "Track Load (Üst Menü Hızlı Takip Butonu)",
    category: "navigation",
    description: "Üst navigasyon çubuğunun sağındaki Track Load aksiyon butonu.",
    route_path: null,
    sort_order: 110,
  },

  // 2. Hero & Animation Controls
  {
    control_key: "btn_hero_track_search",
    label: "Track Shipment (Hero Arama Kutusu)",
    category: "hero",
    description: "Ana sayfa girişindeki takip numarası sorgulama formu ve Track Shipment butonu.",
    route_path: null,
    sort_order: 120,
  },
  {
    control_key: "btn_hero_secondary_track",
    label: "Track Your Shipment (Hero İkincil CTA)",
    category: "hero",
    description: "Hero alanındaki ikincil kargo takip butonu.",
    route_path: null,
    sort_order: 130,
  },
  {
    control_key: "btn_apply_driver_hero",
    label: "ŞOFÖR OLARAK BAŞVUR (Hero CTA & /careers/driver)",
    category: "hero",
    description: "Ana sayfada öne çıkan Şoför Olarak Başvur butonu ve /careers/driver başvuru sayfası.",
    route_path: "/careers/driver",
    sort_order: 135,
  },
  {
    control_key: "btn_hero_replay_arrival",
    label: "Replay Arrival & Telemetry Scan (Hero Tır)",
    category: "hero",
    description: "Hero fotoğrafı üzerindeki Telemetri Tara ve Gelişi Tekrar Oynat butonları.",
    route_path: null,
    sort_order: 140,
  },
  {
    control_key: "btn_corridor_controls",
    label: "Truck Simulation Buttons (Seyir, Çıkış, Fren Testi)",
    category: "hero",
    description: "Koridor tır animasyonundaki Replay Arrival, Highway Cruise, Depart Hub ve Brake Test butonları.",
    route_path: null,
    sort_order: 150,
  },

  // 3. Freight Operations & Commercial Buttons
  {
    control_key: "btn_smart_calculator",
    label: "Smart Quote Calculation & PDF Export",
    category: "services",
    description: "/quote sayfasındaki Navlun Hesapla, PDF İndir ve Teklifi Kaydet butonları.",
    route_path: null,
    sort_order: 160,
  },
  {
    control_key: "btn_tracking_lookup",
    label: "Tracking Query & Sample Selector",
    category: "services",
    description: "/tracking sayfasındaki takip numarası sorgulama ve örnek yük butonları.",
    route_path: null,
    sort_order: 170,
  },
  {
    control_key: "btn_truck_sales_contact",
    label: "Trucks for Sale — Detay & Satıcı İletişim",
    category: "services",
    description: "Satılık truck ilanlarındaki Satıcı İle İletişim butonları ve satın alma talep formu.",
    route_path: null,
    sort_order: 180,
  },
  {
    control_key: "btn_inquiry_submit",
    label: "Send Dispatch Inquiry (İletişim Formları)",
    category: "services",
    description: "Hizmet detay ve iletişim sayfalarındaki talep gönderme butonları.",
    route_path: null,
    sort_order: 190,
  },
  {
    control_key: "btn_career_apply",
    label: "Submit Driver Application (Sürücü Başvuru)",
    category: "services",
    description: "Sürücü kariyer sayfasındaki CDL-A başvuru gönderim butonu.",
    route_path: null,
    sort_order: 200,
  },

  // 4. Platform Modules & Floating Tools
  {
    control_key: "btn_ai_assistant",
    label: "24/7 AI Logistics Assistant Widget",
    category: "tools",
    description: "Sağ alt köşedeki Yapay Zeka Lojistik Asistanı butonu ve sohbet penceresi.",
    route_path: null,
    sort_order: 210,
  },
  {
    control_key: "btn_intelligence_cards",
    label: "Enterprise Intelligence Module Cards",
    category: "tools",
    description: "Ana sayfadaki 8 lojistik zekası keşif kartı (Explore module bağlantıları).",
    route_path: null,
    sort_order: 220,
  },
  {
    control_key: "btn_view_all_services",
    label: "View All Services & Service Division Cards",
    category: "tools",
    description: "Ana sayfadaki Tüm Hizmetleri Gör butonu ve 8 hizmet bölümü kartları.",
    route_path: null,
    sort_order: 230,
  },
  {
    control_key: "btn_contact_dispatch",
    label: "Contact Dispatch (Alt Banner CTA)",
    category: "tools",
    description: "Sayfa sonu kurumsal banner üzerindeki Contact Dispatch butonu.",
    route_path: null,
    sort_order: 240,
  },
  {
    control_key: "sec_inspect_shield",
    label: "Visitor Inspect & Right-Click Shield (Sağ Tık / F12 Koruması)",
    category: "tools",
    description: "Ziyaretçi sayfalarında sağ tık (İncele), F12, Ctrl+Shift+I/J/C ve Ctrl+U kaynak görüntüleme kısayollarını kapatır (Admin paneli hariç).",
    route_path: null,
    sort_order: 250,
  },
];

export function resolveControlKeyForNavHref(href: string): string | null {
  if (href === "/") return "nav_home";
  if (href === "/about") return "nav_about";
  if (href === "/services") return "nav_services";
  if (href === "/tracking") return "nav_tracking";
  if (href === "/quote") return "nav_quote";
  if (href === "/fleet") return "nav_fleet";
  if (href === "/trucks-for-sale") return "nav_trucks_for_sale";
  if (href === "/careers") return "nav_careers";
  if (href === "/blog") return "nav_blog";
  if (href === "/contact") return "nav_contact";
  return null;
}

export function resolveRouteControlKeyForPathname(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === "/about") return "nav_about";
  if (pathname === "/services" || pathname.startsWith("/services/")) return "nav_services";
  if (pathname === "/tracking") return "nav_tracking";
  if (pathname === "/quote") return "nav_quote";
  if (pathname === "/fleet") return "nav_fleet";
  if (pathname === "/trucks-for-sale" || pathname.startsWith("/trucks-for-sale/")) return "nav_trucks_for_sale";
  if (pathname === "/careers") return "nav_careers";
  if (pathname === "/careers/driver") return "btn_apply_driver_hero";
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return "nav_blog";
  if (pathname === "/contact") return "nav_contact";
  return null;
}
