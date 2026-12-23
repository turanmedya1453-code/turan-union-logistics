import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Truck, Globe2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import InquiryForm from "@/components/InquiryForm";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  ensureSeeded();
  const { slug } = await params;
  const db = getDb();
  const svc = db.prepare("SELECT * FROM managed_services WHERE slug = ? AND active = 1").get(slug) as Record<string, unknown> | undefined;
  if (!svc) notFound();

  const features = JSON.parse(String(svc.features_json || "[]")) as string[];
  const idealFor = JSON.parse(String(svc.ideal_for_json || "[]")) as string[];
  const equipment = JSON.parse(String(svc.equipment_json || "[]")) as string[];

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-12">
        <div className="max-w-7xl mx-auto px-6">
          <Link href="/services" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1769D2] hover:underline mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> <T>Back to All Services</T>
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DCE8F5] text-xs font-bold text-[#1769D2]">
                {String(svc.sla)}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-4"><T>{String(svc.title)}</T></h1>
              <p className="text-base text-[#202B38]/80 mt-3 leading-relaxed"><T>{String(svc.description)}</T></p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-[#E2ECF7] rounded-xl p-3.5">
                  <div className="text-[11px] font-bold uppercase text-[#1769D2] flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" /> Capacity</div>
                  <div className="text-xs font-bold text-[#102B50] mt-1">{String(svc.capacity)}</div>
                </div>
                <div className="bg-white border border-[#E2ECF7] rounded-xl p-3.5">
                  <div className="text-[11px] font-bold uppercase text-[#1769D2] flex items-center gap-1.5"><Globe2 className="w-3.5 h-3.5" /> Coverage</div>
                  <div className="text-xs font-bold text-[#102B50] mt-1">{String(svc.coverage)}</div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-xl">
                <img src={String(svc.image)} alt={String(svc.title)} className="w-full h-72 sm:h-88 object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-8">
            <div className="enterprise-card rounded-2xl p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#102B50] mb-4"><T>Operational Capabilities</T></h2>
              <ul className="space-y-3">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm text-[#202B38]/85">
                    <CheckCircle2 className="w-5 h-5 text-[#1769D2] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="enterprise-card rounded-2xl p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#102B50] mb-4"><T>Ideal Industries & Freight Profiles</T></h2>
              <ul className="space-y-2.5 mb-6">
                {idealFor.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[#202B38]/85">
                    <ShieldCheck className="w-4 h-4 text-[#1769D2] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <h3 className="text-sm font-bold text-[#102B50] mb-2"><T>Assigned Equipment Specifications</T></h3>
              <div className="flex flex-wrap gap-2">
                {equipment.map((eq) => (
                  <span key={eq} className="px-3 py-1.5 rounded-xl bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-semibold text-[#102B50]">
                    {eq}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <InquiryForm sourcePage={`service:${String(svc.slug)}`} serviceSlug={String(svc.slug)} />
          </div>
        </div>
      </section>
    </div>
  );
}
