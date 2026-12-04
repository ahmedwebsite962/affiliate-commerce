import type { Metadata } from "next";
import Link from "next/link";
import { BadgePercent, Link2, MessageCircle, Truck, UserPlus, Wallet } from "lucide-react";
import { LogoCoin } from "@/components/brand/LogoCoin";
import { TiltCard } from "@/components/brand/TiltCard";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "برنامج المسوّقين بالعمولة | Magic Partners" },
  description:
    "انضم لبرنامج المسوّقين في Magic Partners: عمولة واضحة على كل منتج، لينك إحالة خاص بيك، طلبات واتساب بسعرك، ومحفظة سحب أرباح فودافون كاش أو إنستاباي أو حساب بنكي.",
  keywords: ["برنامج المسوقين", "التسويق بالعمولة", "أفلييت مصر", "اربح من الإنترنت", "Magic Partners"],
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: BadgePercent, title: "عمولة واضحة على كل منتج", desc: "نسبة ثابتة لكل منتج تظهر لك بالنسبة وبالجنيه للقطعة." },
  { icon: MessageCircle, title: "لينك خاص أو طلب واتساب", desc: "بيع بلينكك، أو ابعت بيانات عميلك على واتساب وبيع بسعرك." },
  { icon: Wallet, title: "محفظة وسحب أرباح", desc: "تابع أرباحك لحظة بلحظة واسحبها فودافون كاش أو إنستاباي أو حساب بنكي." },
];

const STEPS = [
  { icon: UserPlus, title: "سجّل حسابك", desc: "بياناتك بتتراجع وتتفعّل من الإدارة." },
  { icon: Link2, title: "انشر لينكك", desc: "اختار منتجاتك وانسخ لينكك الخاص." },
  { icon: Truck, title: "العميل يستلم", desc: "أول ما الطلب يتسلّم، العمولة تنزل في محفظتك." },
];

export default function PartnersLandingPage() {
  return (
    <main className="relative flex-1 overflow-hidden">
      <div aria-hidden="true" className="hero-aurora pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative mx-auto w-full max-w-5xl px-4 py-16 text-center sm:px-6">
        <LogoCoin className="mx-auto mb-8 h-24 w-24 sm:h-28 sm:w-28" />
        <h1 className="rise-in text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          اكسب مع <span className="gold-text">Magic Partners</span>
        </h1>
        <p className="rise-in rise-delay-1 mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
          سوّق منتجات متجرنا واكسب عمولة على كل طلب يوصل لعميلك، وكمان الزيادة كلها ليك لو بعت بسعر أعلى.
        </p>
        <div className="rise-in rise-delay-2 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/register" title="إنشاء حساب مسوّق جديد" className={buttonVariants({ size: "lg" })}>
            سجّل كمسوّق
          </Link>
          <Link href="/login" title="تسجيل دخول المسوّقين" className={buttonVariants({ variant: "ghost", size: "lg" })}>
            تسجيل الدخول
          </Link>
        </div>

        <ul className="mt-14 grid gap-4 text-start sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="reveal">
              <TiltCard className="h-full rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
                <Icon aria-hidden="true" className="h-6 w-6 text-gold" />
                <h2 className="mt-3 text-base font-bold text-white">{title}</h2>
                <p className="mt-1 text-sm text-slate-400">{desc}</p>
              </TiltCard>
            </li>
          ))}
        </ul>

        <section aria-labelledby="steps-title" className="reveal mt-16">
          <h2 id="steps-title" className="text-2xl font-extrabold text-white">ازاي تبدأ؟</h2>
          <ol className="mt-6 grid gap-4 text-start sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, desc }, i) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-gold/20 bg-gold/[0.04] p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-extrabold text-ink">
                  {(i + 1).toLocaleString("ar-EG")}
                </span>
                <div>
                  <h3 className="flex items-center gap-2 font-bold text-white">
                    <Icon aria-hidden="true" className="h-4 w-4 text-gold" />
                    {title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
