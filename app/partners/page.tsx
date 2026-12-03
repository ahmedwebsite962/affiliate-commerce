import type { Metadata } from "next";
import Link from "next/link";
import { BadgePercent, MessageCircle, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "برنامج المسوّقين بالعمولة | Magic Partners" },
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: BadgePercent, title: "عمولة واضحة على كل منتج", desc: "نسبة ثابتة لكل منتج تظهر لك بالنسبة وبالجنيه للقطعة." },
  { icon: MessageCircle, title: "لينك خاص أو طلب واتساب", desc: "بيع بلينكك، أو ابعت بيانات عميلك على واتساب وبيع بسعرك." },
  { icon: Wallet, title: "محفظة وسحب أرباح", desc: "تابع أرباحك لحظة بلحظة واسحبها فودافون كاش أو إنستاباي أو حساب بنكي." },
];

// Phase 4 replaces this with the full cinematic landing page.
export default function PartnersLandingPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 text-center sm:px-6">
      <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
        اكسب مع <span className="gold-text">Magic Partners</span>
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
        سوّق منتجات متجرنا واكسب عمولة على كل طلب يوصل لعميلك، وكمان الزيادة كلها ليك لو بعت بسعر أعلى.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/register" title="إنشاء حساب مسوّق جديد" className={buttonVariants({ size: "lg" })}>
          سجّل كمسوّق
        </Link>
        <Link href="/login" title="تسجيل دخول المسوّقين" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          تسجيل الدخول
        </Link>
      </div>
      <ul className="mt-14 grid gap-4 text-start sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <li key={title} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
            <Icon aria-hidden="true" className="h-6 w-6 text-gold" />
            <h2 className="mt-3 text-base font-bold text-white">{title}</h2>
            <p className="mt-1 text-sm text-slate-400">{desc}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
