import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function CustomDynamicPage({ params }: { params: Promise<{ slug: string }> }) {
  ensureSeeded();
  const { slug } = await params;
  const db = getDb();
  const page = db.prepare("SELECT * FROM custom_pages WHERE slug = ? AND published = 1").get(slug) as
    | {
        title: string;
        subtitle: string;
        hero_image: string;
        body_content: string;
        cta_label: string | null;
        cta_href: string | null;
      }
    | undefined;

  if (!page) notFound();

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] leading-tight">{page.title}</h1>
            <p className="text-base text-[#202B38]/75 mt-3 leading-relaxed">{page.subtitle}</p>
            {page.cta_label && page.cta_href && (
              <Link
                href={page.cta_href}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl blue-accent-gradient text-white text-sm font-bold shadow-sm"
              >
                {page.cta_label} <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-xl">
              <img src={page.hero_image || "/images/hero-semi-truck.jpg"} alt={page.title} className="w-full h-80 object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 max-w-4xl mx-auto px-6">
        <div className="enterprise-card rounded-3xl p-8 text-base text-[#202B38]/85 leading-relaxed whitespace-pre-line">
          {page.body_content}
        </div>
      </section>
    </div>
  );
}
