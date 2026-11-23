"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  Droplets,
  Flower2,
  Gift,
  ArrowLeft,
  LayoutGrid,
  CheckCircle2,
  ShoppingBag,
  Star,
  X,
  Plus,
  Minus,
  ShieldCheck,
  Truck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  STORE_CATEGORIES,
  MOCK_PRODUCTS,
  type CategorySlug,
  type Product,
} from "@/data/mockProducts";
import ProductCard from "@/components/ProductCard";

const CATEGORY_ICONS: Record<CategorySlug, typeof Sparkles> = {
  "face-care": Sparkles,
  "body-care": Droplets,
  "scrubs-oils": Flower2,
  "care-sets": Gift,
};

export default function ProductsSection() {
  const [activeTab, setActiveTab] = useState<"all" | CategorySlug>("all");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [toastProduct, setToastProduct] = useState<string | null>(null);

  // منتجات سكشن "كل المنتجات" حسب التاب المختار
  const filteredProducts = useMemo(() => {
    if (activeTab === "all") return MOCK_PRODUCTS;
    return MOCK_PRODUCTS.filter((p) => p.categorySlug === activeTab);
  }, [activeTab]);

  const visibleAllProducts =
    activeTab === "all" && !showAllProducts
      ? filteredProducts.slice(0, 8)
      : filteredProducts;

  const handleAddToCart = (product: Product, qty = 1) => {
    setToastProduct(
      qty > 1 ? `تمت إضافة (${qty}) من ${product.name} إلى السلة` : `تمت إضافة "${product.name}" إلى السلة`
    );
    setTimeout(() => {
      setToastProduct((prev) => (prev?.includes(product.name) ? null : prev));
    }, 3200);
  };

  const openQuickView = (product: Product) => {
    setModalQty(1);
    setQuickViewProduct(product);
  };

  return (
    <div dir="rtl" className="relative w-full bg-[#08080A] text-slate-100">
      {/* =========================================================
          السكشن الأول: معرض "كل المنتجات" مع فلتر تفاعلي فوري
         ========================================================= */}
      <section className="relative py-16 sm:py-20">
        {/* إضاءة خفيفة جداً بالـ Radial Gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(750px circle at 50% 0%, rgba(245, 189, 2, 0.06), transparent 60%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* عنوان السكشن الرئيسي */}
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F5BD02]/30 bg-[#F5BD02]/10 px-4 py-1.5 text-xs font-bold text-[#F5BD02]">
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>تشكيلة MAGIC PARTNERS المختارة</span>
              </div>

              <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
                اكتشف <span className="gold-text">جميع منتجات العناية</span>
              </h2>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                تصفّح أحدث تركيبات العناية بالوجه والجسم والزيوت الطبيعية، أو
                انتقل مباشرة إلى القسم المناسب لروتين بشرتك.
              </p>
            </div>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl border border-[#00A2FF]/40 bg-[#0B1D3A]/60 px-5 py-3 text-sm font-bold text-[#00A2FF] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B2244] hover:text-white"
            >
              <span>زيارة المتجر الكامل</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          {/* شريط الفلترة التفاعلي بين كل المنتجات والتصنيفات الأربعة */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#0D0D12] p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("all");
                  setShowAllProducts(false);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                  activeTab === "all"
                    ? "gold-btn text-[#08080A]"
                    : "text-slate-300 hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>الكل ({MOCK_PRODUCTS.length})</span>
              </button>

              {STORE_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.slug];
                const isActive = activeTab === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveTab(cat.slug)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                      isActive
                        ? "gold-btn text-[#08080A]"
                        : "text-slate-300 hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            <span className="hidden px-3 text-xs text-slate-400 xl:inline">
              عرض <strong className="text-[#F5BD02]">{visibleAllProducts.length}</strong>{" "}
              من أصل {filteredProducts.length} منتج
            </span>
          </div>

          {/* شبكة المنتجات */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleAllProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={openQuickView}
              />
            ))}
          </div>

          {/* زر عرض الكل / تقليص (يظهر في حالة اختيار الكل) */}
          {activeTab === "all" && MOCK_PRODUCTS.length > 8 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllProducts((prev) => !prev)}
                className="inline-flex items-center gap-2.5 rounded-xl border border-[#F5BD02]/40 bg-[#121218] px-7 py-3.5 text-sm font-bold text-[#F5BD02] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
              >
                {showAllProducts ? (
                  <>
                    <span>عرض منتجات أقل</span>
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>عرض جميع المنتجات ({MOCK_PRODUCTS.length} منتج)</span>
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          السكاشن الأربعة المستقلة: سكشن خاص لكل تصنيف على حدة
         ========================================================= */}
      {STORE_CATEGORIES.map((category, index) => {
        const Icon = CATEGORY_ICONS[category.slug];
        const categoryProducts = MOCK_PRODUCTS.filter(
          (p) => p.categorySlug === category.slug
        );
        const isEven = index % 2 === 1;
        const isSetsSection = category.slug === "care-sets";

        return (
          <section
            key={category.id}
            id={`section-${category.slug}`}
            className={`relative border-t border-white/[0.06] py-16 sm:py-20 ${
              isSetsSection
                ? "bg-gradient-to-b from-[#0E0D09] via-[#0B0C12] to-[#08080A]"
                : isEven
                ? "bg-[#0B0B0F]"
                : "bg-[#08080A]"
            }`}
          >
            {/* خط إضاءة ذهبي علوي لسكشن المجموعات والهدايا VIP */}
            {isSetsSection && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/75 to-transparent"
              />
            )}

            {/* توهج خفيف متبادل بين الذهبي والسماوي لتمييز كل قسم */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isEven
                  ? "radial-gradient(650px circle at 15% 15%, rgba(0, 162, 255, 0.06), transparent 60%)"
                  : "radial-gradient(650px circle at 85% 15%, rgba(245, 189, 2, 0.06), transparent 60%)",
              }}
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {/* رأس سكشن التصنيف بتصميم معماري فاخر */}
              <div
                className={`mb-10 flex flex-col justify-between gap-6 rounded-2xl border p-6 sm:p-7 lg:flex-row lg:items-center ${
                  isSetsSection
                    ? "border-[#F5BD02]/35 bg-gradient-to-l from-[#181307] via-[#111118] to-[#0B1628] shadow-[0_14px_45px_rgba(0,0,0,0.65)]"
                    : "border-white/[0.07] bg-white/[0.02]"
                }`}
              >
                <div className="flex items-start gap-4 sm:items-center">
                  {/* أيقونة القسم ورقمه */}
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#F5BD02]/35 bg-[#F5BD02]/10 text-[#F5BD02] shadow-[0_0_24px_rgba(245,189,2,0.12)] sm:h-16 sm:w-16">
                    <Icon className="h-7 w-7" />
                    <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border border-[#F5BD02]/50 bg-[#08080A] px-1.5 font-mono text-[10px] font-black text-[#F5BD02]">
                      {category.number}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#00A2FF]/35 bg-[#00A2FF]/10 px-3 py-0.5 text-[11px] font-bold text-[#00A2FF]">
                        {category.badge}
                      </span>
                      <span className="text-xs font-medium text-[#F5BD02]">
                        {category.tagline}
                      </span>
                    </div>

                    <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                      {category.name}
                    </h2>

                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
                      {category.description}
                    </p>
                  </div>
                </div>

                {/* زر عرض كل القسم */}
                <Link
                  href={`/categories/${category.slug}`}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 ${
                    isSetsSection
                      ? "gold-btn text-[#08080A]"
                      : "border border-[#F5BD02]/40 bg-[#121218] text-[#F5BD02] hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
                  }`}
                >
                  <span>عرض كامل القسم</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>

              {/* منتجات التصنيف (4 منتجات) */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categoryProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={(p) => handleAddToCart(p, 1)}
                    onQuickView={openQuickView}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      })}

      {/* =========================================================
          نافذة المعاينة السريعة الفخمة (Quick View Modal)
         ========================================================= */}
      {quickViewProduct && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/82 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-[#F5BD02]/35 bg-[#0C0C11] shadow-[0_30px_100px_rgba(0,0,0,0.95)] md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* زر الإغلاق */}
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="إغلاق المعاينة"
              className="absolute top-4 left-4 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#08080A]/85 text-slate-300 transition-colors hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* صورة المنتج */}
            <div className="relative min-h-[300px] bg-[#121218]">
              <img
                src={quickViewProduct.image}
                alt={quickViewProduct.name}
                className="h-full w-full object-cover"
              />
              {quickViewProduct.badge && (
                <span className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full border border-[#F5BD02]/45 bg-[#08080A]/85 px-3 py-1 text-xs font-bold text-[#F5BD02]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {quickViewProduct.badge}
                </span>
              )}
            </div>

            {/* تفاصيل المنتج */}
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#00A2FF]">
                    {quickViewProduct.categoryName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <Star className="h-3.5 w-3.5 fill-[#F5BD02] text-[#F5BD02]" />
                    <strong>{quickViewProduct.rating.toFixed(1)}</strong>
                    <span className="text-slate-500">
                      ({quickViewProduct.reviewsCount} تقييم)
                    </span>
                  </span>
                </div>

                <h3 className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
                  {quickViewProduct.name}
                </h3>
                <p className="mt-1.5 text-sm text-slate-400">
                  {quickViewProduct.subtitle}
                </p>

                {/* السعر */}
                <div className="mt-4 flex items-baseline gap-2.5 border-y border-white/10 py-3.5">
                  <span className="gold-text text-3xl font-black">
                    {quickViewProduct.price.toLocaleString("en-US")}
                  </span>
                  <span className="text-sm font-bold text-[#F5BD02]">ج.م</span>
                  {quickViewProduct.oldPrice && (
                    <span className="text-sm text-slate-500 line-through">
                      {quickViewProduct.oldPrice.toLocaleString("en-US")} ج.م
                    </span>
                  )}
                </div>

                {/* المواصفات السريعة */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-slate-400">الحجم / المحتوى</span>
                    <p className="mt-0.5 font-bold text-white">
                      {quickViewProduct.size}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <span className="text-slate-400">يناسب البشرة</span>
                    <p className="mt-0.5 font-bold text-white">
                      {quickViewProduct.skinType}
                    </p>
                  </div>
                </div>

                {/* الفوائد */}
                <ul className="mt-4 space-y-2">
                  {quickViewProduct.benefits.map((benefit, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F5BD02]" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* الكمية وأزرار الشراء */}
              <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-3">
                  {/* عداد الكمية */}
                  <div className="flex items-center rounded-xl border border-white/15 bg-[#08080A]">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      className="flex h-11 w-10 items-center justify-center text-slate-300 hover:text-[#00A2FF]"
                      aria-label="تقليل الكمية"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => q + 1)}
                      className="flex h-11 w-10 items-center justify-center text-slate-300 hover:text-[#00A2FF]"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* زر الإضافة للسلة */}
                  <button
                    type="button"
                    onClick={() => {
                      handleAddToCart(quickViewProduct, modalQty);
                      setQuickViewProduct(null);
                    }}
                    className="gold-btn flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-[#08080A] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>
                      أضف للسلة •{" "}
                      {(quickViewProduct.price * modalQty).toLocaleString("en-US")}{" "}
                      ج.م
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-[#F5BD02]" />
                    شحن سريع لجميع المحافظات
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#00A2FF]" />
                    منتج أصلي مضمون
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          إشعار إضافة للسلة عائم (Floating Cart Toast)
         ========================================================= */}
      {toastProduct && (
        <div
          dir="rtl"
          className="fixed bottom-6 left-6 z-[85] flex items-center gap-3 rounded-2xl border border-[#F5BD02]/45 bg-[#0D0D13]/95 px-5 py-3.5 text-sm text-white shadow-[0_18px_50px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span className="font-semibold">{toastProduct}</span>
          <Link
            href="/cart"
            className="mr-2 rounded-lg bg-[#F5BD02]/15 px-3 py-1 text-xs font-bold text-[#F5BD02] transition-colors hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
          >
            عرض السلة
          </Link>
        </div>
      )}
    </div>
  );
}