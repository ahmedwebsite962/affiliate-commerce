import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  Headphones,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { HeroVideo } from "./HeroVideo";

const STORE_TICKER_ITEMS = [
  { icon: Truck, text: "شحن سريع ومؤمّن لجميع المحافظات حتى باب البيت" },
  { icon: CreditCard, text: "الدفع كاش عند الاستلام" },
  { icon: ShieldCheck, text: "منتجات أصلية 100% مختارة بأعلى معايير الجودة" },
  { icon: RefreshCw, text: "سياسة استبدال واسترجاع مرنة خلال 14 يوم" },
  { icon: Sparkles, text: "عروض حصرية وتشكيلات جديدة تتجدد أسبوعياً" },
  { icon: Headphones, text: "خدمة عملاء متواجدة لمساعدتك على مدار الساعة" },
];

export default function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden bg-ink text-slate-100">
      <div aria-hidden="true" className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-gold/10 blur-[140px]" />
      <div aria-hidden="true" className="pointer-events-none absolute top-1/3 left-10 h-80 w-80 rounded-full bg-azure/10 blur-[140px]" />

      <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-4 pb-6 sm:px-6 lg:px-8">
        <div className="hero-stage group relative flex min-h-[560px] w-full items-center overflow-hidden rounded-2xl border border-gold/25 bg-surface shadow-[0_20px_80px_rgba(0,0,0,0.85)] sm:min-h-[620px] lg:min-h-[78vh]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-gold/80 to-transparent" />
          <div aria-hidden="true" className="hero-aurora pointer-events-none absolute inset-0" />

          <HeroVideo src="/hero.mp4" />

          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-l from-ink/85 via-ink/50 to-ink/25" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-ink/90 to-transparent" />

          <div className="relative z-20 mx-auto w-full max-w-7xl px-6 py-16 sm:px-10 lg:px-14">
            <div className="max-w-2xl space-y-6 text-start">
              <div className="rise-in inline-flex items-center gap-2.5 rounded-full border border-gold/35 bg-ink/65 px-4 py-1.5 text-xs font-semibold tracking-wider text-gold backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-gold shadow-[0_0_10px_var(--color-gold)]" />
                <span>MAGIC PARTNERS • متجر التسوق الفاخر</span>
              </div>

              <h1 className="rise-in text-3xl font-extrabold leading-[1.25] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-6xl">
                فخامة الاختيار <span className="gold-text block sm:inline">وجودة تليق بذوقك</span>
              </h1>

              <p className="rise-in rise-delay-1 max-w-xl text-sm leading-relaxed text-slate-200/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] sm:text-lg">
                اكتشف تشكيلة حصرية من أفضل المنتجات المختارة بعناية، بتجربة تسوق سلسة، شحن سريع لجميع المحافظات، وضمان حقيقي على كل طلب.
              </p>

              <div className="rise-in rise-delay-2 flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
                <Link
                  href="/search"
                  title="تسوّق كل المنتجات"
                  className="gold-btn inline-flex items-center justify-center gap-2.5 rounded-xl px-8 py-4 text-sm font-bold text-ink transition-transform duration-300 hover:-translate-y-0.5 sm:text-base"
                >
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  <span>تسوّق الآن</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#section-all"
                  title="تصفّح أقسام المتجر"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-azure/45 bg-ink/60 px-8 py-4 text-sm font-semibold text-white backdrop-blur-md transition-[transform,border-color,color,background-color] duration-300 hover:-translate-y-0.5 hover:border-azure hover:bg-navy/90 hover:text-azure sm:text-base"
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  <span>تصفح الأقسام</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-y border-gold/20 bg-ink-soft py-4">
        <div className="overflow-hidden">
          <ul className="animate-marquee-rtl flex items-center gap-4" aria-label="مميزات المتجر">
            {[...STORE_TICKER_ITEMS, ...STORE_TICKER_ITEMS].map((item, idx) => {
              const Icon = item.icon;
              return (
                <li
                  key={idx}
                  aria-hidden={idx >= STORE_TICKER_ITEMS.length ? true : undefined}
                  className="flex shrink-0 items-center gap-2.5 rounded-full border border-gold/20 bg-surface-3 px-5 py-2.5 text-xs font-medium text-slate-200 transition-colors duration-200 hover:border-azure/60 hover:bg-navy sm:text-sm"
                >
                  <Icon className="h-4 w-4 text-gold" aria-hidden="true" />
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
