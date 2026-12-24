import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AiAssistantWidget from "@/components/AiAssistantWidget";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { LanguageProvider } from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { FeatureControlProvider } from "@/components/FeatureControlProvider";
import { MotionEngine } from "@/components/MotionEngine";
import IntroSplash from "@/components/IntroSplash";
import SnowfallEffect from "@/components/SnowfallEffect";
import ClientInspectShield from "@/components/ClientInspectShield";
import SiteMaintenanceOverlay from "@/components/SiteMaintenanceOverlay";

import { getServerSiteConfig } from "@/lib/site-config-server";

export const dynamic = "force-dynamic";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Turan Union Logistics Inc | Enterprise US Trucking & Domestic Freight",
    template: "%s | Turan Union Logistics Inc",
  },
  description:
    "Reliable Freight. Intelligent Logistics. Coast-to-Coast USA. Enterprise US-domestic FTL, LTL, Temperature-Controlled Reefer, Flatbed, Warehousing, and Real-Time Shipment Intelligence.",
  icons: {
    icon: "/api/brand-assets/favicon",
    apple: "/api/brand-assets/favicon",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const initialSiteConfig = getServerSiteConfig();
  const preloadLogoHref =
    initialSiteConfig.brandAssets?.introLogoUrl || initialSiteConfig.logoUrl || "/images/turan-union-logo.jpg";

  return (
    <html lang="en" className={`${jakarta.variable} ${mono.variable} tu-dark`} suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href={preloadLogoHref} fetchPriority="high" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem("turan_theme_v1")==="light"){document.documentElement.classList.remove("tu-dark");}else{document.documentElement.classList.add("tu-dark");}var p=location.pathname||"/";if(p.indexOf("/ops/")===0||p.indexOf("/drv/")===0||p.indexOf("/cli/")===0)return;if(/googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex/i.test(navigator.userAgent))return;if(sessionStorage.getItem("turan_intro_shown_v1")==="1")return;window.__turanIntroAt=Date.now();document.documentElement.classList.add("tu-intro-lock");document.addEventListener("click",function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest("#turan-intro-skip");if(!b)return;try{sessionStorage.setItem("turan_intro_shown_v1","1");}catch(e){}document.documentElement.classList.remove("tu-intro-lock");},true);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-[#202B38] antialiased transition-colors duration-300">
        <SnowfallEffect />
        <ThemeProvider>
          <LanguageProvider>
            <FeatureControlProvider>
              <SiteConfigProvider initialSiteConfig={initialSiteConfig}>
                <IntroSplash />
                <SiteMaintenanceOverlay />
                <ClientInspectShield />
                <AnalyticsTracker />
                <Navbar />
                <main className="flex-1 flex flex-col">
                  <MotionEngine>{children}</MotionEngine>
                </main>
                <Footer />
                <AiAssistantWidget />
              </SiteConfigProvider>
            </FeatureControlProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
