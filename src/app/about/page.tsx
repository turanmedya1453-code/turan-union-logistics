import Link from "next/link";
import { ShieldCheck, Globe2, Cpu, Award, ArrowRight } from "lucide-react";
import { T } from "@/components/LanguageProvider";
import { getServerSiteConfig } from "@/lib/site-config-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About Us",
  description: "Learn about Turan Union Logistics, our enterprise US-domestic freight architecture, safety governance, and 48-state interstate network.",
};

export default function AboutPage() {
  const cfg = getServerSiteConfig();
  const terminalImg = cfg.brandAssets?.terminalImage || "/images/fleet-terminal.jpg";
  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]"><T>About Turan Union Logistics</T></span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2 leading-tight">
              <T>Built for Modern Enterprise Supply Chains.</T>
            </h1>
            <p className="text-base text-[#202B38]/75 mt-4 leading-relaxed">
              <T>Enterprise US domestic freight transportation, interstate fleet coordination, and real-time logistics intelligence built on safety, transparency, and operational precision.</T>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/services" className="px-5 py-3 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-sm">
                <T>Explore Our Services</T>
              </Link>
              <Link href="/contact" className="px-5 py-3 rounded-xl bg-white border border-[#CBDDF2] text-[#102B50] text-sm font-bold">
                <T>Connect with Leadership</T>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-xl">
              <img src={terminalImg} alt="Turan Union Logistics terminal and semi-truck fleet" className="w-full h-80 object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: ShieldCheck, title: "Safety & Fleet Standards", desc: "ELD & Carrier API Ready" },
            { icon: Cpu, title: "Interactive Route Intelligence", desc: "Corridor distance, travel duration, checkpoint visibility, and disruption feed readiness." },
            { icon: Globe2, title: "48-State US Coverage", desc: "Dedicated coast-to-coast US interstate freight corridors connecting major domestic manufacturing and distribution hubs." },
            { icon: Award, title: "Delivery Performance KPIs", desc: "Track on-time delivery rates, average transit metrics, and lane history in your Customer Portal." },
          ].map((pillar) => (
            <div key={pillar.title} className="enterprise-card rounded-2xl p-6">
              <div className="w-11 h-11 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] flex items-center justify-center text-[#1769D2] mb-4">
                <pillar.icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#102B50]"><T>{pillar.title}</T></h2>
              <p className="text-xs text-[#202B38]/75 mt-2 leading-relaxed"><T>{pillar.desc}</T></p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-3xl bg-[#F4F8FC] border border-[#E2ECF7] p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold text-[#102B50]"><T>Trust, Compliance & Transparency</T></h3>
            <p className="text-sm text-[#202B38]/75 mt-1"><T>Authority & DOT Profile Placeholder Ready</T></p>
          </div>
          <Link href="/quote" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#102B50] text-white text-sm font-bold shrink-0">
            <T>Get a Free Quote</T> <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
