"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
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
  Droplets,
  Flower2,
  Gift,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Crown,
} from "lucide-react";

const MEGA_CATEGORIES = [
  {
    name: "العناية بالوجه والبشرة",
    slug: "face-care",
    desc: "سيروم، غسول، كريمات ترطيب وحماية يومية",
    count: "42 منتج",
    icon: Sparkles,
  },
  {
    name: "العناية بالجسم والترطيب",
    slug: "body-care",
    desc: "لوشن، زبدة جسم، وكريمات تنعيم عميقة",
    count: "36 منتج",
    icon: Droplets,
  },
  {
    name: "السكراب والزيوت الطبيعية",
    slug: "scrubs-oils",
    desc: "مقشرات ناعمة وزيوت طبيعية لتجديد البشرة",
    count: "28 منتج",
    icon: Flower2,
  },
  {
    name: "مجموعات العناية والهدايا",
    slug: "care-sets",
    desc: "باكدجات روتين متكامل بأسعار موفرة",
    count: "18 مجموعة",
    icon: Gift,
  },
];

const QUICK_SEARCH_TAGS = [
  "سيروم للبشرة",
  "غسول وجه",
  "مقشر جسم",
  "زبدة ترطيب",
  "مجموعات الروتين",
];

const NAV_LINKS = [
  { label: "الرئيسية", href: "/" },
  { label: "المتجر", href: "/products" },
  { label: "تتبع طلبك", href: "/track-order" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cartCount = 2;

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
        className="w-full border-b border-[#F5BD02]/15 bg-[#060608]"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-[11px] text-slate-300 sm:px-6 sm:text-xs">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#F5BD02]">
              <Truck className="h-3.5 w-3.5" />
              <span>شحن سريع ومؤمّن لجميع المحافظات</span>
            </span>
            <span className="hidden items-center gap-1.5 text-slate-400 md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00A2FF]" />
              <span>منتجات أصلية 100% ودفع عند الاستلام</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/track-order"
              className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-[#00A2FF]"
            >
              <PackageSearch className="h-3.5 w-3.5 text-[#F5BD02]" />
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
                ? "rounded-2xl border border-[#F5BD02]/30 bg-[#0A0A0E]/88 shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(245,189,2,0.08)] backdrop-blur-md"
                : "rounded-none border-b border-[#F5BD02]/20 bg-[#08080A]/96 backdrop-blur-sm"
            }`}
          >
            {/* خط إضاءة ذهبي علوي */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-12 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/70 to-transparent"
            />

            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              {/* اليمين: اللوجو */}
              <Link
                href="/"
                className="group relative flex shrink-0 items-center gap-3 focus:outline-none"
              >
                <div className="relative h-12 w-28 overflow-hidden rounded-xl border border-[#F5BD02]/35 bg-[#111114] shadow-[0_0_18px_rgba(245,189,2,0.12)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#F5BD02] group-hover:shadow-[0_0_26px_rgba(245,189,2,0.3)] sm:h-13 sm:w-32">
                  <Image
                    src="/logo.jpeg"
                    alt="Magic Partners Logo"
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
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`relative rounded-full px-5 py-2 text-sm font-semibold transition-colors duration-200 ${
                        isActive
                          ? "bg-[#F5BD02]/15 text-[#F5BD02]"
                          : "text-slate-300 hover:bg-[#0B1D3A]/80 hover:text-[#00A2FF]"
                      }`}
                    >
                      {link.label}
                      {isActive && (
                        <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#F5BD02] shadow-[0_0_8px_#F5BD02]" />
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
                      isMegaOpen || pathname.startsWith("/categories")
                        ? "bg-[#0B1D3A] text-[#00A2FF]"
                        : "text-slate-300 hover:bg-[#0B1D3A]/80 hover:text-[#00A2FF]"
                    }`}
                  >
                    <span>الأقسام</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        isMegaOpen ? "rotate-180 text-[#F5BD02]" : ""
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
                    <div className="relative overflow-hidden rounded-2xl border border-[#F5BD02]/25 bg-[#0D0D12]/98 p-5 shadow-[0_25px_70px_rgba(0,0,0,0.92)] backdrop-blur-md">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/70 to-transparent"
                      />

                      <div className="mb-3 flex items-center justify-between px-1">
                        <span className="text-xs font-bold tracking-wider text-[#F5BD02]">
                          أقسام العناية بالجسم والبشرة
                        </span>
                        <Link
                          href="/categories"
                          onClick={() => setIsMegaOpen(false)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#00A2FF] transition-colors hover:text-[#F5BD02]"
                        >
                          <span>عرض كل الأقسام</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {MEGA_CATEGORIES.map((cat) => {
                          const Icon = cat.icon;
                          return (
                            <Link
                              key={cat.slug}
                              href={`/categories/${cat.slug}`}
                              onClick={() => setIsMegaOpen(false)}
                              className="group flex items-start gap-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition-colors duration-200 hover:border-[#00A2FF]/50 hover:bg-[#0B1D3A]/70"
                            >
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F5BD02]/25 bg-[#F5BD02]/10 text-[#F5BD02] transition-colors duration-200 group-hover:border-[#00A2FF]/50 group-hover:bg-[#00A2FF]/15 group-hover:text-[#00A2FF]">
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-white transition-colors group-hover:text-[#F5BD02]">
                                    {cat.name}
                                  </p>
                                  <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-400">
                                    {cat.count}
                                  </span>
                                </div>
                                <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                                  {cat.desc}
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
                  className="group flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-slate-300 transition-colors duration-200 hover:border-[#00A2FF]/60 hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                >
                  <Search className="h-4 w-4" />
                  <span className="hidden text-xs text-slate-400 group-hover:text-slate-200 xl:inline">
                    ابحث عن منتج...
                  </span>
                  <kbd className="hidden rounded border border-white/15 bg-[#08080A] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                    Ctrl K
                  </kbd>
                </button>

                <Link
                  href="/cart"
                  aria-label="سلة التسوق"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition-colors duration-200 hover:border-[#00A2FF]/60 hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5BD02] px-1 text-[10px] font-extrabold text-[#08080A] shadow-[0_0_10px_rgba(245,189,2,0.7)]">
                      {cartCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/login"
                  aria-label="حسابي"
                  className="hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition-colors duration-200 hover:border-[#00A2FF]/60 hover:bg-[#0B1D3A] hover:text-[#00A2FF] sm:flex"
                >
                  <User className="h-4 w-4" />
                </Link>

                {/* زر بوابة المسوّقين */}
                <Link
                  href="/affiliate-program"
                  className="group relative hidden overflow-hidden rounded-xl border border-[#F5BD02]/60 bg-gradient-to-l from-[#1C1606] via-[#13131A] to-[#0B1D3A] px-4 py-2.5 text-xs font-bold text-[#F5BD02] shadow-[0_0_20px_rgba(245,189,2,0.16)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#F5BD02] hover:shadow-[0_0_28px_rgba(245,189,2,0.38)] sm:inline-flex sm:items-center sm:gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="animate-gold-shimmer pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-[#F5BD02]/35 to-transparent"
                  />
                  <Crown className="relative z-10 h-4 w-4 text-[#F5BD02] transition-transform duration-200 group-hover:scale-110" />
                  <span className="relative z-10 whitespace-nowrap">
                    بوابة المسوّقين
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="فتح القائمة"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5BD02]/30 bg-[#F5BD02]/10 text-[#F5BD02] transition-colors hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF] lg:hidden"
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
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#F5BD02]/35 bg-[#0D0D12] shadow-[0_25px_90px_rgba(0,0,0,0.95)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02] to-transparent"
            />

            <form
              action="/products"
              method="GET"
              className="flex items-center gap-3 border-b border-white/10 px-5 py-4"
            >
              <Search className="h-5 w-5 shrink-0 text-[#F5BD02]" />
              <input
                ref={searchInputRef}
                type="text"
                name="q"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن سيروم، غسول، لوشن، مقشر جسم، أو مجموعة عناية..."
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none sm:text-base"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-[#00A2FF] hover:text-[#00A2FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="p-5">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-[#F5BD02]" />
                <span>عمليات بحث شائعة الآن</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SEARCH_TAGS.map((tag) => (
                  <Link
                    key={tag}
                    href={`/products?q=${encodeURIComponent(tag)}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="rounded-full border border-[#F5BD02]/20 bg-white/[0.03] px-4 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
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
          className={`absolute top-0 right-0 flex h-full w-[84%] max-w-sm flex-col border-l border-[#F5BD02]/25 bg-[#09090D] p-5 shadow-2xl transition-transform duration-300 ease-out ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="relative h-11 w-28 overflow-hidden rounded-xl border border-[#F5BD02]/35 bg-[#111114]">
              <Image
                src="/logo.jpeg"
                alt="Magic Partners"
                fill
                sizes="112px"
                className="object-cover scale-[1.22] mix-blend-lighten"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-slate-300 hover:border-[#00A2FF] hover:text-[#00A2FF]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-1.5 overflow-y-auto">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? "border border-[#F5BD02]/30 bg-[#F5BD02]/10 text-[#F5BD02]"
                      : "text-slate-200 hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                  }`}
                >
                  <span>{link.label}</span>
                  <ArrowLeft className="h-4 w-4 opacity-60" />
                </Link>
              );
            })}

            <div className="pt-4">
              <p className="mb-2 px-2 text-xs font-bold text-[#F5BD02]">
                أقسام العناية بالجسم والبشرة
              </p>
              <div className="grid grid-cols-1 gap-2">
                {MEGA_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.slug}
                      href={`/categories/${cat.slug}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-sm text-slate-200 hover:border-[#00A2FF]/50 hover:bg-[#0B1D3A]"
                    >
                      <Icon className="h-4 w-4 text-[#F5BD02]" />
                      <span>{cat.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
            <Link
              href="/affiliate-program"
              onClick={() => setIsMobileMenuOpen(false)}
              className="gold-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-[#08080A]"
            >
              <Crown className="h-4 w-4" />
              <span>دخول بوابة المسوّقين</span>
            </Link>

            <Link
              href="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#00A2FF]/35 bg-[#0B1D3A]/60 py-3 text-sm font-semibold text-slate-100 hover:border-[#00A2FF] hover:text-[#00A2FF]"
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