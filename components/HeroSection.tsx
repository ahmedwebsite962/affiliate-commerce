"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Truck,
  ShieldCheck,
  RefreshCw,
  CreditCard,
  Sparkles,
  Headphones,
  ShoppingBag,
  LayoutGrid,
} from "lucide-react";

const STORE_TICKER_ITEMS = [
  { icon: Truck, text: "شحن سريع ومؤمّن لجميع المحافظات حتى باب البيت" },
  { icon: CreditCard, text: "دفع آمن عند الاستلام أو عبر البطاقات البنكية" },
  { icon: ShieldCheck, text: "منتجات أصلية 100% مختارة بأعلى معايير الجودة" },
  { icon: RefreshCw, text: "سياسة استبدال واسترجاع مرنة خلال 14 يوم" },
  { icon: Sparkles, text: "عروض حصرية وتشكيلات جديدة تتجدد أسبوعياً" },
  { icon: Headphones, text: "خدمة عملاء متواجدة لمساعدتك على مدار الساعة" },
];

export default function HeroSection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <section
      dir="rtl"
      className="relative w-full bg-[#08080A] text-slate-100 overflow-hidden"
    >
      {/* إضاءة محيطية خفيفة في الخلفية */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-[#F5BD02]/10 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-10 h-80 w-80 rounded-full bg-[#00A2FF]/10 blur-[140px]"
      />

      {/* 1. حاوية الفيديو السينمائية + الكتابة فوق الفيديو */}
      <div className="relative mx-auto w-full max-w-[1600px] px-3 pt-4 pb-6 sm:px-6 lg:px-8">
        <div className="group relative flex min-h-[560px] w-full items-center overflow-hidden rounded-2xl border border-[#F5BD02]/25 bg-[#0E0E12] shadow-[0_20px_80px_rgba(0,0,0,0.85)] sm:min-h-[620px] lg:min-h-[78vh]">
          {/* خط لمعان ذهبي علوي دقيق */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/80 to-transparent"
          />

          {/* الفيديو في الخلفية */}
          <video
            ref={videoRef}
            src="/hero.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* تظليل سينمائي ناعم من اليمين والأسفل لإبراز الكتابة مع الحفاظ على وضوح الفيديو */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-l from-[#08080A]/85 via-[#08080A]/50 to-[#08080A]/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#08080A]/90 to-transparent"
          />

          {/* المحتوى النصي والأزرار فوق الفيديو */}
          <div className="relative z-20 mx-auto w-full max-w-7xl px-6 py-16 sm:px-10 lg:px-14">
            <div className="max-w-2xl space-y-6 text-right">
              {/* شارة هوية المتجر */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[#F5BD02]/35 bg-[#08080A]/65 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#F5BD02] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#F5BD02] shadow-[0_0_10px_#F5BD02]" />
                <span>MAGIC PARTNERS • متجر التسوق الفاخر</span>
              </div>

              {/* العنوان الرئيسي */}
              <h1 className="text-3xl font-extrabold leading-[1.25] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-6xl">
                فخامة الاختيار{" "}
                <span className="gold-text block sm:inline">
                  وجودة تليق بذوقك
                </span>
              </h1>

              {/* الوصف */}
              <p className="max-w-xl text-sm leading-relaxed text-slate-200/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] sm:text-lg">
                اكتشف تشكيلة حصرية من أفضل المنتجات المختارة بعناية، بتجربة
                تسوق سلسة، شحن سريع لجميع المحافظات، وضمان حقيقي على كل طلب.
              </p>

              {/* أزرار المتجر */}
              <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
                <Link
                  href="/products"
                  className="gold-btn inline-flex items-center justify-center gap-2.5 rounded-xl px-8 py-4 text-sm font-bold text-[#08080A] transition-all duration-300 hover:-translate-y-0.5 sm:text-base"
                >
                  <ShoppingBag className="h-5 w-5" />
                  <span>تسوّق الآن</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                <Link
                  href="/categories"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#00A2FF]/45 bg-[#08080A]/60 px-8 py-4 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B2244]/90 hover:text-[#00A2FF] hover:shadow-[0_0_25px_rgba(0,162,255,0.25)] sm:text-base"
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>تصفح الأقسام</span>
                </Link>
              </div>
            </div>
          </div>

          {/* أزرار التحكم في الفيديو (الزاوية السفلية اليسرى) */}
          <div className="absolute bottom-5 left-5 z-30 flex items-center gap-2 opacity-80 transition-opacity duration-300 group-hover:opacity-100">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "إيقاف الفيديو" : "تشغيل الفيديو"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5BD02]/35 bg-[#08080A]/75 text-[#F5BD02] backdrop-blur-md transition-all duration-200 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "تشغيل الصوت" : "كتم الصوت"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5BD02]/35 bg-[#08080A]/75 text-[#F5BD02] backdrop-blur-md transition-all duration-200 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. شريط الكروت المتحرك تلقائياً تحت الفيديو (مميزات المتجر) */}
      <div className="relative border-y border-[#F5BD02]/20 bg-[#0C0C10] py-4">
        <div className="overflow-hidden">
          <div className="animate-marquee-rtl flex items-center gap-4">
            {[...STORE_TICKER_ITEMS, ...STORE_TICKER_ITEMS].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="flex shrink-0 items-center gap-2.5 rounded-full border border-[#F5BD02]/20 bg-[#13131A] px-5 py-2.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:border-[#00A2FF]/60 hover:bg-[#0B1D3A] sm:text-sm"
                >
                  <Icon className="h-4 w-4 text-[#F5BD02]" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}