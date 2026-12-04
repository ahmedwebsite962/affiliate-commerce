import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getLatestArticles } from "@/lib/blog/queries";
import { ArticleCard } from "./ArticleCard";

/** Home section: the 5 newest blog articles from EasyOrders. Renders nothing when there are none. */
export async function LatestArticles() {
  const articles = await getLatestArticles(5);
  if (articles.length === 0) return null;
  const [first, ...rest] = articles;
  return (
    <section aria-labelledby="latest-articles-title" className="reveal mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold text-gold">
            <BookOpen aria-hidden="true" className="h-4 w-4" /> المدونة
          </p>
          <h2 id="latest-articles-title" className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            أحدث <span className="gold-text">المقالات</span>
          </h2>
          <p className="mt-2 text-sm text-slate-400">نصايح وأسرار العناية بالبشرة من خبرائنا.</p>
        </div>
        <Link href="/blog" title="كل مقالات المدونة" className="text-sm font-bold text-azure hover:text-gold">
          كل المقالات ←
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-2 lg:row-span-2 lg:col-span-1">
          <ArticleCard article={first} />
        </div>
        {rest.map((a) => (
          <ArticleCard key={a.slug} article={a} />
        ))}
      </div>
    </section>
  );
}
