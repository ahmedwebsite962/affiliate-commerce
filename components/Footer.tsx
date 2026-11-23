"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUp,
  ArrowLeft,
  Sparkles,
  Droplets,
  Flower2,
  Gift,
  Crown,
  Truck,
  ShieldCheck,
  RefreshCw,
  CreditCard,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
  Send,
  PackageSearch,
} from "lucide-react";

const CATEGORY_LINKS = [
  { name: "العناية بالوجه والبشرة", href: "/categories/face-care", icon: Sparkles },
  { name: "العناية بالجسم والترطيب", href: "/categories/body-care", icon: Droplets },
  { name: "السكراب والزيوت الطبيعية", href: "/categories/scrubs-oils", icon: Flower2 },
  { name: "مجموعات العناية والهدايا", href: "/categories/care-sets", icon: Gift },
];

const QUICK_LINKS = [
  { name: "جميع المنتجات", href: "/products" },
  { name: "تتبع طلبك الآن", href: "/track-order" },
  { name: "حسابي وطلباتي", href: "/account" },
  { name: "سلة التسوق", href: "/cart" },
];

const LEGAL_LINKS = [
  { name: "سياسة الاستبدال والاسترجاع", href: "/refund-policy" },
  { name: "الشروط والأحكام", href: "/terms" },
  { name: "سياسة الخصوصية", href: "/privacy-policy" },
];

const TRUST_PILLARS = [
  {
    icon: Truck,
    title: "شحن سريع ومؤمّن",
    desc: "توصيل مبرد ومحكم لجميع المحافظات",
  },
  {
    icon: ShieldCheck,
    title: "أصالة مضمونة 100%",
    desc: "تركيبات مختبرة وآمنة لكل أنواع البشرة",
  },
  {
    icon: CreditCard,
    title: "دفع مرن وآمن",
    desc: "عند الاستلام أو بالبطاقات و InstaPay",
  },
  {
    icon: RefreshCw,
    title: "استبدال خلال 14 يوم",
    desc: "سياسة مرنة تحفظ حقك بكل سهولة",
  },
];

const PAYMENT_BADGES = ["الدفع عند الاستلام", "VISA", "Mastercard", "InstaPay"];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      dir="rtl"
      className="relative mt-20 w-full overflow-hidden border-t border-[#F5BD02]/25 bg-[#060608] text-slate-200"
    >
      {/* إضاءة معمارية ناعمة بالـ Radial Gradient (صفر حمل على السكرول) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(700px circle at 80% 0%, rgba(245, 189, 2, 0.08), transparent 58%), radial-gradient(600px circle at 15% 25%, rgba(0, 162, 255, 0.07), transparent 58%)",
        }}
      />

      {/* خط إضاءة ذهبي علوي فاصل */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/80 to-transparent"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        {/* 1. البطاقة المزدوجة الفخمة: نادي الإشراقة الحصري + بوابة المسوّقين */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* كارت النشرة البريدية VIP */}
          <div className="relative overflow-hidden rounded-2xl border border-[#F5BD02]/25 bg-gradient-to-bl from-[#13131A] via-[#0C0C10] to-[#080B12] p-6 shadow-[0_18px_55px_rgba(0,0,0,0.75)] sm:p-8 lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/70 to-transparent"
            />

            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5BD02]/30 bg-[#F5BD02]/10 px-3.5 py-1 text-[11px] font-bold text-[#F5BD02]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>نادي الإشراقة الحصري • VIP GLOW CLUB</span>
            </div>

            <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
              احصل على <span className="gold-text">خصم 15% فوري</span> على أول
              روتين عناية لك
            </h2>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-400 sm:text-sm">
              اشترك لتصلك الإصدارات الجديدة، ونصائح خبراء البشرة، والعروض
              الموسمية الحصرية قبل الجميع.
            </p>

            {subscribed ? (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3.5 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <span>
                  أهلاً بك في عائلة Magic Partners! تم تسجيل بريدك بنجاح وكود
                  الخصم في طريقه إليك.
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="mt-5 flex flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="اكتب بريدك الإلكتروني هنا..."
                    className="h-12 w-full rounded-xl border border-white/10 bg-[#08080A]/90 pr-10 pl-4 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-[#00A2FF] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="gold-btn inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-[#08080A] transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <span>اشترك الآن</span>
                  <Send className="h-4 w-4 -rotate-90" />
                </button>
              </form>
            )}
          </div>

          {/* كارت بوابة المسوّقين المميز */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#F5BD02]/35 bg-gradient-to-br from-[#171206] via-[#0D1018] to-[#081529] p-6 shadow-[0_18px_55px_rgba(0,0,0,0.75)] sm:p-8 lg:col-span-5">
            {/* لمعة ذهبية عابرة */}
            <span
              aria-hidden="true"
              className="animate-gold-shimmer pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-[#F5BD02]/15 to-transparent"
            />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00A2FF]/35 bg-[#00A2FF]/10 px-3.5 py-1 text-[11px] font-bold text-[#00A2FF]">
                <Crown className="h-3.5 w-3.5 text-[#F5BD02]" />
                <span>MAGIC PARTNERS • AFFILIATE PORTAL</span>
              </div>

              <h3 className="mt-3 text-xl font-extrabold text-white">
                هل لديك جمهور أو شغف بالتسويق؟
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300/90 sm:text-sm">
                شارك منتجات العناية الأكثر طلباً واربح عمولات مجزية على كل طلب
                مؤكد مع لوحة إحصائيات ومحفظة سحب لحظية.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/affiliate-program"
                className="inline-flex items-center gap-2 rounded-xl border border-[#F5BD02]/60 bg-[#F5BD02]/15 px-5 py-3 text-sm font-bold text-[#F5BD02] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F5BD02] hover:text-[#08080A] hover:shadow-[0_0_25px_rgba(245,189,2,0.4)]"
              >
                <span>انضم كبائع وشريك</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-slate-200 transition-colors hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
              >
                <span>دخول الشركاء</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 2. شريط ضمانات الثقة */}
        <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group flex items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors duration-200 hover:border-[#00A2FF]/45 hover:bg-[#0B1D3A]/45"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F5BD02]/25 bg-[#F5BD02]/10 text-[#F5BD02] transition-colors duration-200 group-hover:border-[#00A2FF]/50 group-hover:bg-[#00A2FF]/15 group-hover:text-[#00A2FF]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 3. الشبكة الرئيسية للفوتر (4 أعمدة متوازنة) */}
        <div className="mt-12 grid grid-cols-1 gap-10 border-t border-white/10 pt-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* العمود 1: الهوية واللوجو والسوشيال */}
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="group inline-block focus:outline-none">
              <div className="relative h-16 w-40 overflow-hidden rounded-xl border border-[#F5BD02]/40 bg-[#111114] shadow-[0_0_25px_rgba(245,189,2,0.14)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#F5BD02] group-hover:shadow-[0_0_32px_rgba(245,189,2,0.3)]">
                <Image
                  src="/logo.jpeg"
                  alt="Magic Partners Logo"
                  fill
                  sizes="160px"
                  className="object-cover object-center scale-[1.22] mix-blend-lighten"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_16px_rgba(8,8,10,0.9)]"
                />
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              وجهتك الفاخرة لمنتجات العناية بالجسم والبشرة؛ نجمع بين نقاء
              المكونات وفعالية التركيبات لنمنحك تجربة عناية يومية فائقة الجودة
              تصل إليك بأمان أينما كنت.
            </p>

            {/* حالة خدمة العملاء */}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>فريق استشارات البشرة متاح الآن لخدمتك</span>
            </div>

            {/* أيقونات السوشيال ميديا */}
            <div className="flex items-center gap-2.5 pt-1">
              {/* Instagram */}
              <a
                href="#"
                aria-label="إنستغرام"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>

              {/* TikTok */}
              <a
                href="#"
                aria-label="تيك توك"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </a>

              {/* Facebook */}
              <a
                href="#"
                aria-label="فيسبوك"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>

              {/* WhatsApp */}
              <a
                href="#"
                aria-label="واتساب"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F5BD02] hover:bg-[#F5BD02]/15 hover:text-[#F5BD02]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </a>
            </div>
          </div>

          {/* العمود 2: التصنيفات الأربعة */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-[#F5BD02]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F5BD02]" />
              <span>أقسام العناية</span>
            </h3>
            <ul className="mt-5 space-y-3">
              {CATEGORY_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-2.5 text-sm text-slate-300 transition-colors duration-200 hover:text-[#00A2FF]"
                    >
                      <Icon className="h-4 w-4 text-[#F5BD02]/80 transition-transform duration-200 group-hover:scale-110 group-hover:text-[#00A2FF]" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
              <li className="pt-1">
                <Link
                  href="/categories"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5BD02] transition-colors hover:text-[#00A2FF]"
                >
                  <span>تصفح كل الأقسام</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* العمود 3: روابط سريعة وسياسات المتجر */}
          <div className="lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-[#F5BD02]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F5BD02]" />
              <span>روابط تهمك</span>
            </h3>
            <ul className="mt-5 space-y-2.5">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 transition-all duration-200 hover:-translate-x-1 hover:text-[#00A2FF]"
                  >
                    <span>{item.name}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-white/10 pt-4">
              <ul className="space-y-2">
                {LEGAL_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-xs text-slate-400 transition-colors hover:text-[#F5BD02]"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* العمود 4: التواصل السريع ووسائل الدفع */}
          <div className="space-y-5 lg:col-span-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-[#F5BD02]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F5BD02]" />
              <span>تواصل معنا</span>
            </h3>

            <div className="space-y-3">
              <a
                href="tel:+201000000000"
                className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-slate-300 transition-colors hover:border-[#00A2FF]/50 hover:bg-[#0B1D3A]/60 hover:text-white"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#F5BD02]" />
                <div>
                  <p className="text-[11px] text-slate-400">خدمة العملاء والطلبات</p>
                  <p dir="ltr" className="mt-0.5 text-right font-semibold text-white">
                    +20 100 000 0000
                  </p>
                </div>
              </a>

              <a
                href="mailto:support@magicpartners.com"
                className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-slate-300 transition-colors hover:border-[#00A2FF]/50 hover:bg-[#0B1D3A]/60 hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#00A2FF]" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">البريد الرسمي</p>
                  <p className="mt-0.5 truncate font-semibold text-white">
                    support@magicpartners.com
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-2.5 px-1 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#F5BD02]" />
                <span>يومياً من 10 صباحاً حتى 11 مساءً</span>
              </div>
            </div>

            {/* شارات طرق الدفع الآمنة */}
            <div className="pt-1">
              <p className="mb-2.5 text-[11px] font-semibold text-slate-400">
                طرق الدفع المعتمدة
              </p>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_BADGES.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-lg border border-white/10 bg-[#0D0D12] px-2.5 py-1.5 text-[11px] font-bold tracking-wide text-slate-200 transition-colors hover:border-[#F5BD02]/40 hover:text-[#F5BD02]"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 4. التوقيع المعماري العملاق بعرض الشاشة */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative mt-12 select-none overflow-hidden py-2 text-center"
        >
          <p
            dir="ltr"
            className="mx-auto whitespace-nowrap font-black tracking-[0.18em] text-transparent"
            style={{
              fontSize: "clamp(2.2rem, 8.6vw, 7.2rem)",
              lineHeight: 1,
              backgroundImage:
                "linear-gradient(180deg, rgba(245, 189, 2, 0.22) 0%, rgba(245, 189, 2, 0.04) 75%, transparent 100%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
            }}
          >
            MAGIC PARTNERS
          </p>
        </div>

        {/* 5. الشريط السفلي النهائي + زر الصعود للأعلى */}
        <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-center text-xs text-slate-400 sm:text-right">
            © {year}{" "}
            <span className="font-bold text-[#F5BD02]">Magic Partners</span> —
            جميع الحقوق محفوظة.
          </p>

          <div className="flex items-center gap-3">
            <Link
              href="/track-order"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
            >
              <PackageSearch className="h-3.5 w-3.5 text-[#F5BD02]" />
              <span>تتبع شحنتك</span>
            </Link>

            {/* زر الصعود للأعلى */}
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="العودة لأعلى الصفحة"
              className="group flex h-10 w-10 items-center justify-center rounded-full border border-[#F5BD02]/45 bg-[#121217] text-[#F5BD02] shadow-[0_0_20px_rgba(245,189,2,0.18)] transition-all duration-200 hover:-translate-y-1 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF] hover:shadow-[0_0_25px_rgba(0,162,255,0.3)]"
            >
              <ArrowUp className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}