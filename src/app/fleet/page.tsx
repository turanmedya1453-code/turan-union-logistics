import Link from "next/link";
import { Truck, ShieldCheck, Gauge, Snowflake, Layers, ArrowRight } from "lucide-react";
import { T } from "@/components/LanguageProvider";
import { getServerSiteConfig } from "@/lib/site-config-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Fleet & Equipment",
  description: "Inspect Turan Union Logistics Class-8 tractors, 53ft dry vans, multi-temp reefers, flatbeds, and telematics safety standards.",
};

export default function FleetPage() {
  const cfg = getServerSiteConfig();
  const EQUIPMENT = [
    { name: "53' Air-Ride Dry Van Fleet", specs: "Up to 45,000 lbs · 26–30 Pallets", image: cfg.brandAssets?.fleetDryVanImage || "/images/hero-semi-truck.jpg", icon: Truck },
    { name: "53' Temperature-Controlled Reefers", specs: "-20°F to +70°F Dual-Zone", image: cfg.brandAssets?.fleetReeferImage || "/images/reefer-cold-chain.jpg", icon: Snowflake },
    { name: "48' / 53' Flatbed & Step-Deck", specs: "Up to 48,000 lbs · Heavy Tarps", image: cfg.brandAssets?.fleetFlatbedImage || "/images/cross-border-corridor.jpg", icon: Layers },
    { name: "26' Liftgate Urban Box Trucks", specs: "10,000 lbs Payload · Hydraulic Liftgate", image: cfg.brandAssets?.fleetBoxTruckImage || "/images/last-mile-delivery.jpg", icon: Gauge },
  ];
  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]"><T>Modern Equipment & Safety</T></span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2">
            <T>Enterprise Fleet & Telematics Standards</T>
          </h1>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {EQUIPMENT.map((item) => (
            <div key={item.name} className="enterprise-card rounded-3xl overflow-hidden flex flex-col">
              <div className="h-56 overflow-hidden bg-[#EAF2FB]">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1769D2] mb-2">
                    <item.icon className="w-4 h-4" />
                    <span>{item.specs}</span>
                  </div>
                  <h2 className="text-xl font-bold text-[#102B50]">{item.name}</h2>
                </div>
                <div className="mt-5 pt-4 border-t border-[#E2ECF7] flex justify-between items-center">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102B50]">
                    <ShieldCheck className="w-4 h-4 text-[#1769D2]" /> <T>ELD & Carrier API Ready</T>
                  </span>
                  <Link href="/quote" className="text-xs font-bold text-[#1769D2] hover:underline inline-flex items-center gap-1">
                    <T>Get a Quote</T> <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
