import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { JsonLd } from "@/components/store/JsonLd";
import ProductCard from "@/components/store/ProductCard";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductPurchase } from "@/components/store/ProductPurchase";
import { getPrerenderProductSlugs, getProductDetail, getRelatedProducts } from "@/lib/catalog/queries";
import { piastersToEgp } from "@/lib/money";
import { BRAND_NAME, STORE_URL } from "@/lib/site";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = await getPrerenderProductSlugs();
  // Cache Components requires at least one param; unknown slugs render on demand.
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

function shortTitle(name: string): string {
  return name.length > 60 ? `${name.slice(0, 57).trim()}…` : name;
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetail(decodeURIComponent(slug));
  if (!product) return { title: "المنتج غير موجود", robots: { index: false } };
  const url = `/p/${product.slug}`;
  return {
    title: shortTitle(product.name),
    description: product.metaDescription,
    keywords: [product.name, ...product.categories.map((c) => c.name), BRAND_NAME, "الدفع عند الاستلام"],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: product.name,
      description: product.metaDescription,
      images: product.images.slice(0, 4).map((src) => ({ url: src, alt: product.name })),
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const product = await getProductDetail(decodeURIComponent(slug));
  if (!product) notFound();
  const related = await getRelatedProducts(product.slug);
  const mainCategory = product.category;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.metaDescription,
          image: product.images,
          sku: product.sku ?? undefined,
          brand: { "@type": "Brand", name: BRAND_NAME },
          category: mainCategory?.name,
          offers: {
            "@type": "Offer",
            url: `${STORE_URL}/p/${product.slug}`,
            priceCurrency: "EGP",
            price: piastersToEgp(product.price).toFixed(2),
            availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: BRAND_NAME },
          },
        }}
      />
      <Breadcrumbs
        items={[
          { name: "الرئيسية", href: "/" },
          ...(mainCategory ? [{ name: mainCategory.name, href: `/category/${mainCategory.slug}` }] : []),
          { name: product.name, href: `/p/${product.slug}` },
        ]}
      />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images} name={product.name} />

        <div className="space-y-5">
          {mainCategory ? (
            <Link href={`/category/${mainCategory.slug}`} title={`تسوّق ${mainCategory.name}`} className="text-sm font-bold text-azure hover:text-gold">
              {mainCategory.name}
            </Link>
          ) : null}
          <h1 className="text-2xl leading-snug font-extrabold text-white sm:text-3xl">{product.name}</h1>
          <ProductPurchase
            productId={product.id}
            slug={product.slug}
            image={product.images[0] ?? null}
            name={product.name}
            price={product.price}
            compareAtPrice={product.compareAtPrice}
            inStock={product.inStock}
            variants={product.variants}
          />
        </div>
      </div>

      {product.descriptionHtml ? (
        <section aria-labelledby="desc-title" className="mt-12 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 sm:p-8">
          <h2 id="desc-title" className="text-xl font-extrabold text-white">
            تفاصيل المنتج
          </h2>
          <div
            className="prose-store mt-4 space-y-3 text-sm leading-loose text-slate-300 sm:text-base"
            dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
          />
        </section>
      ) : null}

      {related.length ? (
        <section aria-labelledby="related-title" className="mt-14">
          <h2 id="related-title" className="text-xl font-extrabold text-white sm:text-2xl">
            منتجات <span className="gold-text">قد تعجبك</span>
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
