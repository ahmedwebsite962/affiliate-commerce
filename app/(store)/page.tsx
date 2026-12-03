import type { Metadata } from "next";
import HeroSection from "@/components/store/HeroSection";
import ProductsSection from "@/components/store/ProductsSection";

export const metadata: Metadata = {
  title: { absolute: "Magic Partners | متجر التسوق الفاخر" },
  description:
    "اكتشف تشكيلة حصرية من أفضل المنتجات المختارة بعناية في متجر Magic Partners: شحن سريع لجميع المحافظات، دفع عند الاستلام، وضمان حقيقي على كل طلب.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <main className="min-h-screen bg-ink text-slate-100">
      <HeroSection />
      <ProductsSection />
    </main>
  );
}
