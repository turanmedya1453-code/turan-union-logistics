import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Services",
  description:
    "Explore US-domestic FTL, LTL, Temperature-Controlled Reefer, Flatbed & Step-Deck, Expedited Shipping, Dedicated Fleet, Warehousing & Distribution, and Last-Mile Delivery.",
};

export default function ServicesPage() {
  ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT * FROM managed_services WHERE active = 1 ORDER BY sort_order ASC, id ASC").all() as Array<Record<string, unknown>>;

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]">
            <T>Full-Spectrum Freight Architecture</T>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2">
            <T>Enterprise Logistics Services</T>
          </h1>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {rows.map((svc) => {
            const features = JSON.parse(String(svc.features_json || "[]")) as string[];
            return (
              <div key={String(svc.slug)} className="enterprise-card rounded-3xl overflow-hidden flex flex-col">
                <div className="h-56 overflow-hidden bg-[#EAF2FB]">
                  <img src={String(svc.image)} alt={String(svc.title)} className="w-full h-full object-cover" />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1769D2]">{String(svc.coverage)}</span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F4F8FC] border border-[#DCE8F5] text-[#102B50]">
                        {String(svc.sla)}
                      </span>
                    </div>
                    <h2 className="text-2xl font-bold text-[#102B50]"><T>{String(svc.title)}</T></h2>
                    <p className="text-sm text-[#202B38]/75 mt-2 leading-relaxed"><T>{String(svc.tagline)}</T></p>
                    <ul className="mt-4 space-y-2">
                      {features.slice(0, 3).map((f) => (
                        <li key={f} className="flex items-start gap-2 text-xs text-[#202B38]/85">
                          <CheckCircle2 className="w-4 h-4 text-[#1769D2] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#E2ECF7] flex items-center justify-between">
                    <Link href={`/services/${String(svc.slug)}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1769D2] hover:text-[#102B50]">
                      <T>View Specs & Quote</T> <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link href="/quote" className="px-4 py-2 rounded-xl bg-[#F4F8FC] hover:bg-[#1769D2] text-[#102B50] hover:text-white text-xs font-bold transition-colors">
                      <T>Get a Quote</T>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
