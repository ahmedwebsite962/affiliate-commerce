import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "lucide-react";
import ProductCard from "@/components/store/ProductCard";
import { Input } from "@/components/ui/input";
import { searchProducts } from "@/lib/catalog/queries";
import { formatNumber } from "@/lib/money";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const q = typeof (await searchParams).q === "string" ? String((await searchParams).q).trim() : "";
  return {
    title: q ? `نتائج البحث عن «${q.slice(0, 40)}»` : "البحث في المنتجات",
    description: "ابحث في منتجات العناية بالبشرة والسيرومات والزيوت.",
    alternates: { canonical: "/search" },
    // Result pages are thin/duplicate content.
    robots: { index: false, follow: true },
  };
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  const results = q ? await searchProducts(q) : [];

  return (
    <>
      <form action="/search" role="search" className="mb-8 flex gap-2">
        <label htmlFor="q" className="sr-only">ابحث عن منتج</label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder="ابحث عن سيروم، كريم، زيت…" />
        <button type="submit" aria-label="بحث" className="gold-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-ink">
          <Search className="h-5 w-5" />
        </button>
      </form>
      {q ? (
        <p className="mb-4 text-sm text-slate-400" aria-live="polite">
          {results.length ? `${formatNumber(results.length)} نتيجة لـ «${q}»` : `مفيش نتايج لـ «${q}». جرّب كلمة تانية.`}
        </p>
      ) : null}
      {results.length ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {results.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : null}
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white sm:text-3xl">البحث في المنتجات</h1>
      <Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-white/[0.03]" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
