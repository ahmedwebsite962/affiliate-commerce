import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { JsonLd } from "@/components/store/JsonLd";
import ProductCard from "@/components/store/ProductCard";
import { getCategoryPage, getPrerenderCategorySlugs } from "@/lib/catalog/queries";
import { formatNumber } from "@/lib/money";
import { STORE_BRAND_NAME, STORE_URL } from "@/lib/site";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = await getPrerenderCategorySlugs();
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryPage(decodeURIComponent(slug));
  if (!data) return { title: "القسم غير موجود", robots: { index: false } };
  const { category, products } = data;
  const description = `تسوّق ${category.name} من ${STORE_BRAND_NAME}: ${formatNumber(products.length)} منتج بأسعار مميزة، شحن لجميع المحافظات والدفع عند الاستلام.`;
  return {
    title: category.name,
    description,
    keywords: [category.name, `${category.name} أونلاين`, `شراء ${category.name}`, STORE_BRAND_NAME],
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: {
      url: `/category/${category.slug}`,
      title: `${category.name} | ${STORE_BRAND_NAME}`,
      description,
      images: category.thumb ? [{ url: category.thumb, alt: category.name }] : undefined,
    },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const data = await getCategoryPage(decodeURIComponent(slug));
  if (!data) notFound();
  const { category, subcategories, products } = data;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: category.name,
          url: `${STORE_URL}/category/${category.slug}`,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: products.length,
            itemListElement: products.slice(0, 30).map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${STORE_URL}/p/${p.slug}`,
              name: p.name,
            })),
          },
        }}
      />
      <Breadcrumbs
        items={[
          { name: "الرئيسية", href: "/" },
          ...(category.parent ? [{ name: category.parent.name, href: `/category/${category.parent.slug}` }] : []),
          { name: category.name, href: `/category/${category.slug}` },
        ]}
      />

      <header className="mt-6 flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
        {category.thumb ? (
          <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-gold/35">
            <Image src={category.thumb} alt={`قسم ${category.name}`} title={category.name} fill sizes="64px" className="object-cover" />
          </span>
        ) : null}
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{category.name}</h1>
          <p className="mt-1 text-sm text-slate-400">{formatNumber(products.length)} منتج متاح</p>
        </div>
      </header>

      {subcategories.length ? (
        <nav aria-label="أقسام فرعية" className="mt-5 flex flex-wrap gap-2">
          {subcategories.map((s) => (
            <Link
              key={s.slug}
              href={`/category/${s.slug}`}
              title={`تسوّق ${s.name}`}
              className="rounded-full border border-gold/25 bg-white/[0.03] px-4 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-azure hover:bg-navy hover:text-azure"
            >
              {s.name} ({formatNumber(s.productCount)})
            </Link>
          ))}
        </nav>
      ) : null}

      {products.length ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-slate-400">لا توجد منتجات في هذا القسم حالياً.</p>
      )}
    </main>
  );
}
