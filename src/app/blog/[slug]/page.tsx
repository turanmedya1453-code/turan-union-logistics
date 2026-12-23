import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, User } from "lucide-react";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { T } from "@/components/LanguageProvider";

export const dynamic = "force-dynamic";

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  ensureSeeded();
  const { slug } = await params;
  const db = getDb();
  const post = db.prepare("SELECT * FROM blog_posts WHERE slug = ? AND published = 1").get(slug) as
    | { title: string; category: string; excerpt: string; content: string; image_url: string; author: string; created_at: string }
    | undefined;

  if (!post) notFound();

  return (
    <article className="bg-white min-h-screen py-12">
      <div className="max-w-4xl mx-auto px-6">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1769D2] hover:underline mb-6">
          <ArrowLeft className="w-3.5 h-3.5" /> <T>Back to Logistics News</T>
        </Link>
        <span className="inline-block px-3 py-1 rounded-full bg-[#F4F8FC] border border-[#DCE8F5] text-xs font-bold text-[#1769D2]">{post.category}</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102B50] mt-3 leading-tight">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#202B38]/65 mt-3 mb-8">
          <span className="inline-flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {post.author}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {post.created_at.slice(0, 10)}</span>
        </div>
        <div className="rounded-3xl overflow-hidden border border-[#DCE8F5] shadow-lg mb-8">
          <img src={post.image_url} alt={post.title} className="w-full h-72 sm:h-96 object-cover" />
        </div>
        <div className="prose max-w-none text-[#202B38] space-y-4 leading-relaxed text-base whitespace-pre-line">{post.content}</div>
      </div>
    </article>
  );
}
