import type { Metadata } from "next";
import HeroSection from "@/components/store/HeroSection";
import ProductsSection from "@/components/store/ProductsSection";
import { JsonLd } from "@/components/store/JsonLd";
import { LatestArticles } from "@/components/store/LatestArticles";
import { getStoreCategories, getStoreProducts } from "@/lib/catalog/queries";
import { STORE_BRAND_NAME, STORE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${STORE_BRAND_NAME} | منتجات طبيعية لصحتك وجمالك` },
  description:
    "تسوّق من Magic Herbal مكملات غذائية طبيعية للتحكم في الوزن ومنتجات عناية بالبشرة بفيتامين C، أصلية ومرخصة، بشحن سريع لجميع المحافظات والدفع عند الاستلام.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [products, categories] = await Promise.all([getStoreProducts(), getStoreCategories()]);
  return (
    <main className="min-h-screen bg-ink text-slate-100">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: STORE_BRAND_NAME,
          url: STORE_URL,
          inLanguage: "ar-EG",
          publisher: { "@type": "Organization", name: STORE_BRAND_NAME, url: STORE_URL, logo: `${STORE_URL}/brand/magic-herbal-icon.png` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${STORE_URL}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <HeroSection featured={products.filter((p) => p.inStock)} />
      <ProductsSection products={products} categories={categories} />
      <LatestArticles />
    </main>
  );
}
