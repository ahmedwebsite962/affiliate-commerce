import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  Headphones,
  LayoutGrid,
  Leaf,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import type { StoreProductCard } from "@/lib/catalog/types";
import { formatEGP } from "@/lib/money";

const STORE_TICKER_ITEMS = [
  { icon: Truck, text: "شحن سريع ومؤمّن لجميع المحافظات حتى باب البيت" },
  { icon: CreditCard, text: "الدفع كاش عند الاستلام" },
  { icon: ShieldCheck, text: "منتجات أصلية 100% ومرخصة" },
  { icon: RefreshCw, text: "سياسة استبدال واسترجاع مرنة خلال 14 يوم" },
  { icon: Sparkles, text: "عروض وباقات جديدة باستمرار" },
  { icon: Headphones, text: "خدمة عملاء متواجدة لمساعدتك" },
];

const TRUST = [
  { icon: Leaf, text: "مكونات طبيعية" },
  { icon: BadgeCheck, text: "أصلي ومرخص" },
  { icon: Truck, text: "شحن لكل المحافظات" },
];

export default function HeroSection({ featured = [] }: { featured?: StoreProductCard[] }) {
  const shown = featured.filter((p) => p.image).slice(0, 3);
  const [main, ...side] = shown;

  return (
    <section className="relative w-full overflow-hidden bg-ink text-slate-100">
      <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-4 pb-6 sm:px-6 lg:px-8">
        <div className="hero-stage relative overflow-hidden rounded-3xl border border-gold/15 bg-gradient-to-bl from-surface via-ink-soft to-leaf-soft shadow-card">
          <div aria-hidden="true" className="hero-aurora pointer-events-none absolute inset-0 opacity-70" />
          <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute -top-10 -end-10 h-64 w-64 rotate-[200deg] text-leaf/20">
            <path fill="currentColor" d="M100 10c40 30 70 70 60 120-8 38-40 58-60 60-20-2-52-22-60-60C30 80 60 40 100 10Z" />
            <path fill="none" stroke="var(--color-surface)" strokeWidth="3" d="M100 30v160M100 80l-30-20M100 110l34-24M100 140l-36-22" />
          </svg>

          <div className="relative z-10 grid items-center gap-10 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:px-14 lg:py-20">
            <div className="max-w-2xl space-y-6 text-start">
              <div className="rise-in inline-flex items-center gap-2.5 rounded-full border border-azure/30 bg-surface/80 px-4 py-1.5 text-xs font-bold text-azure backdrop-blur">
                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                <span dir="ltr">MAGIC HERBAL</span>
                <span aria-hidden="true">•</span>
                <span>طبيعي لصحتك وجمالك</span>
              </div>

              <h1 className="rise-in text-3xl font-extrabold leading-[1.3] text-white sm:text-5xl lg:text-[3.6rem]">
                قوة الطبيعة <span className="gold-text block">لصحتك وجمالك</span>
              </h1>

              <p className="rise-in rise-delay-1 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-lg">
                مكملات غذائية طبيعية ومنتجات عناية بالبشرة مختارة بعناية، أصلية ومرخصة 100%، بشحن سريع لجميع المحافظات والدفع عند الاستلام.
              </p>

              <div className="rise-in rise-delay-2 flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Link
                  href="/search"
                  title="تسوّق كل المنتجات"
                  className="gold-btn inline-flex items-center justify-center gap-2.5 rounded-xl px-8 py-4 text-sm font-bold transition-transform duration-300 hover:-translate-y-0.5 sm:text-base"
                >
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  <span>تسوّق الآن</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#section-all"
                  title="تصفّح أقسام المتجر"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-azure/40 bg-surface/80 px-8 py-4 text-sm font-bold text-azure transition-[transform,border-color,background-color] duration-300 hover:-translate-y-0.5 hover:border-azure hover:bg-leaf-soft sm:text-base"
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  <span>تصفح الأقسام</span>
                </Link>
              </div>

              <ul className="rise-in rise-delay-2 flex flex-wrap gap-x-5 gap-y-2 pt-2" aria-label="ليه تشتري من عندنا">
                {TRUST.map(({ icon: Icon, text }) => (
                  <li key={text} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 sm:text-sm">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf-soft text-azure">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            {main ? (
              <div className="relative mx-auto w-full max-w-md lg:max-w-lg">
                <div aria-hidden="true" className="absolute inset-6 rounded-full bg-gradient-to-tr from-gold/20 to-leaf/30 blur-3xl" />
                <Link
                  href={`/p/${main.slug}`}
                  title={main.name}
                  className="group relative block overflow-hidden rounded-3xl border border-white/10 bg-surface p-4 shadow-card transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface-2">
                    <Image
                      src={main.image!}
                      alt={main.name}
                      title={main.name}
                      fill
                      priority
                      sizes="(min-width: 1024px) 32rem, 90vw"
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 px-1 pt-3">
                    <p className="line-clamp-1 text-sm font-bold text-white">{main.name}</p>
                    <span className="shrink-0 rounded-full bg-gold/10 px-3 py-1 text-sm font-extrabold text-gold">{formatEGP(main.price)}</span>
                  </div>
                </Link>
                {side.map((p, i) => (
                  <Link
                    key={p.id}
                    href={`/p/${p.slug}`}
                    title={p.name}
                    className={`absolute hidden h-28 w-28 overflow-hidden rounded-2xl border border-white/10 bg-surface p-2 shadow-card transition-transform duration-300 hover:-translate-y-1 sm:block ${
                      i === 0 ? "-start-10 top-10" : "-end-8 bottom-24"
                    }`}
                  >
                    <Image src={p.image!} alt={p.name} title={p.name} fill sizes="112px" className="object-contain p-2" />
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative border-y border-gold/10 bg-surface py-4">
        <div className="overflow-hidden">
          <ul className="animate-marquee-rtl flex items-center gap-4" aria-label="مميزات المتجر">
            {[...STORE_TICKER_ITEMS, ...STORE_TICKER_ITEMS].map((item, idx) => {
              const Icon = item.icon;
              return (
                <li
                  key={idx}
                  aria-hidden={idx >= STORE_TICKER_ITEMS.length ? true : undefined}
                  className="flex shrink-0 items-center gap-2.5 rounded-full border border-azure/15 bg-ink-soft px-5 py-2.5 text-xs font-semibold text-slate-200 sm:text-sm"
                >
                  <Icon className="h-4 w-4 text-azure" aria-hidden="true" />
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
