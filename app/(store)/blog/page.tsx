import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/store/ArticleCard";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { getArticlePage } from "@/lib/blog/queries";
import { formatNumber } from "@/lib/money";
import { STORE_BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "المدونة",
  description: `مقالات ونصايح العناية بالبشرة والجسم والسيرومات والزيوت الطبيعية من ${STORE_BRAND_NAME}.`,
  keywords: ["مدونة العناية بالبشرة", "نصائح البشرة", "روتين العناية", "سيروم", STORE_BRAND_NAME],
  alternates: { canonical: "/blog" },
  openGraph: { url: "/blog", title: `المدونة | ${STORE_BRAND_NAME}` },
};

async function ArticleGrid({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const raw = Number((await searchParams).page);
  const page = Number.isInteger(raw) && raw > 1 && raw < 1000 ? raw : 1;
  const { articles, totalPages } = await getArticlePage(page);
  if (articles.length === 0) {
    return <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center text-slate-400">مفيش مقالات منشورة لسه.</p>;
  }
  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a, i) => (
          <ArticleCard key={a.slug} article={a} priority={i < 3} />
        ))}
      </div>
      {totalPages > 1 ? (
        <nav aria-label="صفحات المدونة" className="mt-10 flex flex-wrap justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={p === 1 ? "/blog" : `/blog?page=${p}`}
              title={`صفحة ${formatNumber(p)}`}
              aria-current={p === page ? "page" : undefined}
              className={`flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-bold ${p === page ? "border-gold bg-gold text-ink" : "border-white/10 text-slate-300 hover:border-azure hover:text-azure"}`}
            >
              {formatNumber(p)}
            </Link>
          ))}
        </nav>
      ) : null}
    </>
  );
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "الرئيسية", href: "/" }, { name: "المدونة", href: "/blog" }]} />
      <h1 className="mb-2 mt-4 text-3xl font-extrabold text-white">المدونة</h1>
      <p className="mb-8 text-sm text-slate-400">كل اللي محتاجة تعرفيه عن العناية ببشرتك وجسمك.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white/[0.03]" />}>
        <ArticleGrid searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
