import type { Metadata } from "next";
import HeroSection from "@/components/HeroSection";
import ProductsSection from "@/components/ProductsSection";

export const metadata: Metadata = {
  title: "Magic Partners | متجر العناية الفاخرة بالجسم والبشرة",
  description:
    "اكتشف تشكيلة حصرية من أفضل منتجات العناية بالوجه والجسم والزيوت الطبيعية ومجموعات الهدايا في متجر Magic Partners.",
};

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#08080A] text-slate-100">
      <HeroSection />
      <ProductsSection />
    </main>
  );
}