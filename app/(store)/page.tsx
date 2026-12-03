import type { Metadata } from "next";
import HeroSection from "@/components/store/HeroSection";
import ProductsSection from "@/components/store/ProductsSection";
import { JsonLd } from "@/components/store/JsonLd";
import { LatestArticles } from "@/components/store/LatestArticles";
import { getStoreCategories, getStoreProducts } from "@/lib/catalog/queries";
import { BRAND_NAME, STORE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${BRAND_NAME} | متجر التسوق الفاخر` },
  description:
    "اكتشف تشكيلة حصرية من أفضل منتجات العناية بالوجه والجسم والزيوت الطبيعية ومجموعات الهدايا في متجر Magic Partners: شحن سريع لجميع المحافظات ودفع عند الاستلام.",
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
          name: BRAND_NAME,
          url: STORE_URL,
          inLanguage: "ar-EG",
          potentialAction: {
            "@type": "SearchAction",
            target: `${STORE_URL}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <HeroSection />
      <ProductsSection products={products} categories={categories} />
      <LatestArticles />
    </main>
  );
}
