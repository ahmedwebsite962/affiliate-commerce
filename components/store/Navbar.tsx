"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { partnersUrl } from "@/lib/site";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  PackageSearch,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Crown,
  Package,
} from "lucide-react";
import { formatNumber } from "@/lib/money";
import { useCart } from "@/lib/cart/store";

const NAV_LINKS = [
  { label: "الرئيسية", href: "/", title: "الصفحة الرئيسية" },
  { label: "المتجر", href: "/search", title: "كل منتجات المتجر" },
  { label: "المدونة", href: "/blog", title: "مقالات ونصائح العناية" },
  { label: "تتبع طلبك", href: "/track", title: "تتبع حالة طلبك" },
];

export type NavCategory = { slug: string; name: string; thumb: string | null; productCount: number };

export default function Navbar({ categories }: { categories: NavCategory[] }) {
  const megaCategories = categories.slice(0, 8);
  const quickSearchTags = categories.slice(0, 5).map((c) => c.name);
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { count: cartCount } = useCart();

  // متابعة السكرول لتحويل الهيدر لجزيرة زجاجية عائمة بدون Re-render زائد
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 56;
      setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // اختصار لوحة المفاتيح Ctrl+K للبحث و Esc للإغلاق
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsMegaOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  return (
    <>
      {/* 1. الشريط العلوي */}
      <div
        dir="rtl"
        className="w-full border-b border-gold/15 bg-ink-deep"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-[11px] text-slate-300 sm:px-6 sm:text-xs">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-gold">
              <Truck className="h-3.5 w-3.5" />
              <span>شحن سريع ومؤمّن لجميع المحافظات</span>
            </span>
            <span className="hidden items-center gap-1.5 text-slate-400 md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-azure" />
              <span>منتجات أصلية 100% ودفع عند الاستلام</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/track"
              title="تتبع شحنتك"
              className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-azure"
            >
              <PackageSearch className="h-3.5 w-3.5 text-gold" />
              <span>تتبع شحنتك</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. جسم الهيدر الرئيسي الثابت مع السكرول */}
      <header dir="rtl" className="sticky top-0 z-50 h-20 w-full">
        <div
          className={`mx-auto h-full transform-gpu transition-[transform,max-width,padding] duration-300 ease-out ${
            isScrolled
              ? "max-w-7xl translate-y-2.5 px-3 sm:px-6"
              : "max-w-full translate-y-0 px-0"
          }`}
        >
          <div
            className={`relative flex h-full items-center transition-[background-color,border-color,border-radius,box-shadow] duration-300 ease-out ${
              isScrolled
                ? "rounded-2xl border border-gold/30 bg-ink-soft/88 shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(245,189,2,0.08)] backdrop-blur-md"
                : "rounded-none border-b border-gold/20 bg-ink/96 backdrop-blur-sm"
            }`}
          >
            {/* خط إضاءة ذهبي علوي */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-12 top-0 h-[1px] bg-gradient-to-r from-transparent via-gold/70 to-transparent"
            />

            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              {/* اليمين: اللوجو */}
              <Link
                href="/"
                title="Magic Partners — الصفحة الرئيسية"
                aria-label="Magic Partners — الصفحة الرئيسية"
                className="group relative flex shrink-0 items-center gap-3 focus:outline-none"
              >
                <div className="relative h-12 w-28 overflow-hidden rounded-xl border border-gold/35 bg-surface-2 shadow-[0_0_18px_rgba(245,189,2,0.12)] transition-[border-color,box-shadow] duration-300 group-hover:border-gold group-hover:shadow-[0_0_26px_rgba(245,189,2,0.3)] sm:h-13 sm:w-32">
                  <Image
                    src="/logo.jpeg"
                    alt="شعار Magic Partners"
                    title="Magic Partners"
                    fill
                    priority
                    sizes="130px"
                    className="object-cover object-center scale-[1.22] mix-blend-lighten transition-transform duration-300 group-hover:scale-[1.27]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_14px_rgba(8,8,10,0.9)]"
                  />
                </div>
              </Link>

              {/* الوسط: روابط التنقل + قائمة الأقسام الأربعة */}
              <nav
                aria-label="التنقل الرئيسي"
                className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.025] p-1.5 lg:flex"
              >
                {NAV_LINKS.map((link) => {
                  const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      title={link.title}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative rounded-full px-5 py-2 text-sm font-semibold transition-colors duration-200 ${
                        isActive
                          ? "bg-gold/15 text-gold"
                          : "text-slate-300 hover:bg-navy/80 hover:text-azure"
                      }`}
                    >
                      {link.label}
                      {isActive && (
                        <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_8px_#F5BD02]" />
                      )}
                    </Link>
                  );
                })}

                {/* زر قائمة الأقسام (Mega Menu) */}
                <div
                  className="relative"
                  onMouseEnter={() => setIsMegaOpen(true)}
                  onMouseLeave={() => setIsMegaOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setIsMegaOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition-colors duration-200 ${
                      isMegaOpen || pathname.startsWith("/category")
                        ? "bg-navy text-azure"
                        : "text-slate-300 hover:bg-navy/80 hover:text-azure"
                    }`}
                  >
                    <span>الأقسام</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isMegaOpen ? "rotate-180 text-gold" : ""
                      }`}
                    />
                  </button>

                  {/* القائمة العملاقة للتصنيفات الأربعة */}
                  <div
                    className={`absolute top-full right-1/2 z-50 mt-3 w-[640px] translate-x-1/2 origin-top transition-[opacity,transform] duration-200 ${
                      isMegaOpen
                        ? "pointer-events-auto scale-100 opacity-100"
                        : "pointer-events-none scale-95 opacity-0"
                    }`}
                  >
                    <div className="relative overflow-hidden rounded-2xl border border-gold/25 bg-surface/98 p-5 shadow-[0_25px_70px_rgba(0,0,0,0.92)] backdrop-blur-md">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-gold/70 to-transparent"
                      />

                      <div className="mb-3 flex items-center justify-between px-1">
                        <span className="text-xs font-bold tracking-wider text-gold">
                          أقسام العناية بالجسم والبشرة
                        </span>
                        <Link
                          href="/search"
                          title="عرض كل الأقسام"
                          onClick={() => setIsMegaOpen(false)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-azure transition-colors hover:text-gold"
                        >
                          <span>عرض كل الأقسام</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {megaCategories.map((cat) => {
                          return (
                            <Link
                              key={cat.slug}
                              href={`/category/${cat.slug}`}
                      title={`تسوّق ${cat.name}`}
                              onClick={() => setIsMegaOpen(false)}
                              className="group flex items-start gap-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition-colors duration-200 hover:border-azure/50 hover:bg-navy/70"
                            >
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10 text-gold transition-colors duration-200 group-hover:border-azure/50 group-hover:bg-azure/15 group-hover:text-azure">
                                {cat.thumb ? (
                                  <Image src={cat.thumb} alt={`قسم ${cat.name}`} title={cat.name} width={44} height={44} className="h-full w-full rounded-xl object-cover" />
                                ) : (
                                  <Package className="h-5 w-5" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-white transition-colors group-hover:text-gold">
                                    {cat.name}
                                  </p>
                                  <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-400">
                                    {formatNumber(cat.productCount)} منتج
                                  </span>
                                </div>
                                <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                                  تسوّق {cat.name}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </nav>

              {/* اليسار: البحث + السلة + الحساب + زر بوابة المسوّقين */}
              <div className="flex items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(true)}
                  aria-label="البحث في المتجر"
                  className="group flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-slate-300 transition-colors duration-200 hover:border-azure/60 hover:bg-navy hover:text-azure"
                >
                  <Search className="h-4 w-4" />
                  <span className="hidden text-xs text-slate-400 group-hover:text-slate-200 xl:inline">
                    ابحث عن منتج...
                  </span>
                  <kbd className="hidden rounded border border-white/15 bg-ink px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                    Ctrl K
                  </kbd>
                </button>

                <Link
                  href="/cart"
                  title="سلة التسوق"
                  aria-label="سلة التسوق"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition-colors duration-200 hover:border-azure/60 hover:bg-navy hover:text-azure"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-extrabold text-ink shadow-[0_0_10px_rgba(245,189,2,0.7)]">
                      {formatNumber(cartCount)}
                    </span>
                  )}
                </Link>

                <Link
                  href={partnersUrl("/login")}
                  title="تسجيل دخول المسوّقين"
                  aria-label="حسابي"
                  className="hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition-colors duration-200 hover:border-azure/60 hover:bg-navy hover:text-azure sm:flex"
                >
                  <User className="h-4 w-4" />
                </Link>

                {/* زر بوابة المسوّقين */}
                <Link
                  href={partnersUrl("/")}
                  title="برنامج المسوّقين بالعمولة"
                  className="group relative hidden overflow-hidden rounded-xl border border-gold/60 bg-gradient-to-l from-[#1C1606] via-surface-3 to-navy px-4 py-2.5 text-xs font-bold text-gold shadow-[0_0_20px_rgba(245,189,2,0.16)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_0_28px_rgba(245,189,2,0.38)] sm:inline-flex sm:items-center sm:gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="animate-gold-shimmer pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-gold/35 to-transparent"
                  />
                  <Crown className="relative z-10 h-4 w-4 text-gold transition-transform duration-200 group-hover:scale-110" />
                  <span className="relative z-10 whitespace-nowrap">
                    بوابة المسوّقين
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="فتح القائمة"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold transition-colors hover:border-azure hover:bg-navy hover:text-azure lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 3. نافذة البحث السينمائية العائمة */}
      {isSearchOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/80 px-4 pt-20 backdrop-blur-sm sm:pt-28"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-gold/35 bg-surface shadow-[0_25px_90px_rgba(0,0,0,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-gold to-transparent"
            />

            <form
              action="/search"
              method="GET"
              className="flex items-center gap-3 border-b border-white/10 px-5 py-4"
            >
              <Search className="h-5 w-5 shrink-0 text-gold" />
              <input
                ref={searchInputRef}
                type="search"
                name="q"
                aria-label="ابحث في المتجر"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن سيروم، غسول، لوشن، مقشر جسم، أو مجموعة عناية..."
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none sm:text-base"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="إغلاق البحث"
                title="إغلاق البحث"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-azure hover:text-azure"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="p-5">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                <span>عمليات بحث شائعة الآن</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {quickSearchTags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/search?q=${encodeURIComponent(tag)}`}
                    title={`ابحث عن ${tag}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="rounded-full border border-gold/20 bg-white/[0.03] px-4 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-azure hover:bg-navy hover:text-azure"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. القائمة الجانبية للموبايل */}
      <div
        dir="rtl"
        className={`fixed inset-0 z-[65] transition-opacity duration-300 lg:hidden ${
          isMobileMenuOpen
            ? "pointer-events-auto bg-black/75 opacity-100"
            : "pointer-events-none bg-transparent opacity-0"
        }`}
        onClick={() => setIsMobileMenuOpen(false)}
      >
        <aside
          className={`absolute top-0 right-0 flex h-full w-[84%] max-w-sm flex-col border-l border-gold/25 bg-ink-soft p-5 shadow-2xl transition-transform duration-300 ease-out ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="relative h-11 w-28 overflow-hidden rounded-xl border border-gold/35 bg-surface-2">
              <Image
                src="/logo.jpeg"
                alt="شعار Magic Partners"
                title="Magic Partners"
                fill
                sizes="112px"
                className="object-cover scale-[1.22] mix-blend-lighten"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-slate-300 hover:border-azure hover:text-azure"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-1.5 overflow-y-auto">
            {NAV_LINKS.map((link) => {
              const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={link.title}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? "border border-gold/30 bg-gold/10 text-gold"
                      : "text-slate-200 hover:bg-navy hover:text-azure"
                  }`}
                >
                  <span>{link.label}</span>
                  <ArrowLeft className="h-4 w-4 opacity-60" />
                </Link>
              );
            })}

            <div className="pt-4">
              <p className="mb-2 px-2 text-xs font-bold text-gold">
                أقسام العناية بالجسم والبشرة
              </p>
              <div className="grid grid-cols-1 gap-2">
                {megaCategories.map((cat) => {
                  return (
                    <Link
                      key={cat.slug}
                      href={`/category/${cat.slug}`}
                      title={`تسوّق ${cat.name}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-sm text-slate-200 hover:border-azure/50 hover:bg-navy"
                    >
                      <Package className="h-4 w-4 text-gold" />
                      <span>{cat.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
            <Link
              href={partnersUrl("/")}
                  title="برنامج المسوّقين بالعمولة"
              onClick={() => setIsMobileMenuOpen(false)}
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-ink"
            >
              <Crown className="h-4 w-4" />
              <span>دخول بوابة المسوّقين</span>
            </Link>

            <Link
              href={partnersUrl("/login")}
                  title="تسجيل دخول المسوّقين"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-azure/35 bg-navy/60 py-3 text-sm font-semibold text-slate-100 hover:border-azure hover:text-azure"
            >
              <User className="h-4 w-4" />
              <span>تسجيل الدخول / حسابي</span>
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}