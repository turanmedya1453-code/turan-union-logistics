import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog & Logistics News",
  description: "Industry briefs on US interstate freight capacity, Scope 3 freight emissions, and cold-chain logistics.",
};

export default function BlogPage() {
  ensureSeeded();
  const db = getDb();
  const posts = db
    .prepare("SELECT id, slug, title, category, excerpt, image_url, author, created_at FROM blog_posts WHERE published = 1 ORDER BY id DESC")
    .all() as Array<{ id: number; slug: string; title: string; category: string; excerpt: string; image_url: string; author: string; created_at: string }>;

  return (
    <div className="bg-white min-h-screen">
      <section className="bg-[#F4F8FC] border-b border-[#E2ECF7] py-14">
        <div className="max-w-7xl mx-auto px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#1769D2]"><T>Logistics Intelligence Briefs</T></span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102B50] mt-2"><T>Blog & Logistics News</T></h1>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="enterprise-card rounded-3xl overflow-hidden flex flex-col group">
              <div className="h-52 overflow-hidden bg-[#EAF2FB]">
                <img src={post.image_url} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F8FC] border border-[#DCE8F5] font-bold text-[#1769D2]">{post.category}</span>
                    <span className="text-[#202B38]/60 inline-flex items-center gap-1"><Calendar className="w-3 h-3" /> {post.created_at.slice(0, 10)}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#102B50] group-hover:text-[#1769D2] transition-colors">{post.title}</h2>
                  <p className="text-xs text-[#202B38]/75 mt-2 leading-relaxed">{post.excerpt}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#F0F5FB] flex items-center justify-between text-xs font-bold text-[#1769D2]">
                  <span>{post.author}</span>
                  <span className="inline-flex items-center gap-1"><T>Read Article</T> <ArrowRight className="w-3.5 h-3.5" /></span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
