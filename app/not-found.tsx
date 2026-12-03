import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "الصفحة غير موجودة", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="gold-text text-7xl font-black">٤٠٤</p>
      <h1 className="mt-4 text-2xl font-extrabold text-white">الصفحة دي مش موجودة</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">ممكن يكون الرابط اتغيّر أو المنتج مبقاش متاح.</p>
      <Link href="/" title="العودة للصفحة الرئيسية" className={`${buttonVariants({ size: "lg" })} mt-8`}>
        العودة للرئيسية
      </Link>
    </main>
  );
}
