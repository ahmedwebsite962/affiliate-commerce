"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  LayoutGrid,
  CheckCircle2,
  ShoppingBag,
  X,
  Plus,
  Minus,
  ShieldCheck,
  Truck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { StoreCategory, StoreProductCard } from "@/lib/catalog/types";
import { formatEGPAmount, formatNumber } from "@/lib/money";
import ProductCard from "@/components/store/ProductCard";
import { CategoryMarquee } from "@/components/store/CategoryMarquee";
import { useCart } from "@/lib/cart/store";

const INITIAL_VISIBLE = 8;
const MAX_TABS = 6;
const MAX_CATEGORY_SECTIONS = 4;
const PRODUCTS_PER_SECTION = 10;
const MIN_MARQUEE_ITEMS = 3;

type Props = {
  products: StoreProductCard[];
  categories: StoreCategory[];
};

export default function ProductsSection({ products, categories }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("all");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<StoreProductCard | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [toastProduct, setToastProduct] = useState<string | null>(null);
  const { add } = useCart();

  const tabs = categories.slice(0, MAX_TABS);

  const filteredProducts = useMemo(() => {
    if (activeTab === "all") return products;
    return products.filter((p) => p.topCategorySlugs.includes(activeTab));
  }, [activeTab, products]);

  const visibleAllProducts =
    activeTab === "all" && !showAllProducts ? filteredProducts.slice(0, INITIAL_VISIBLE) : filteredProducts;

  const categorySections = useMemo(
    () =>
      categories
        .map((category) => ({
          category,
          items: products.filter((p) => p.topCategorySlugs.includes(category.slug)).slice(0, PRODUCTS_PER_SECTION),
        }))
        .filter((s) => s.items.length > 0)
        .slice(0, MAX_CATEGORY_SECTIONS),
    [categories, products],
  );

  const handleAddToCart = (product: StoreProductCard, qty = 1) => {
    setToastProduct(
      qty > 1
        ? `تمت إضافة (${formatNumber(qty)}) من ${product.name} إلى السلة`
        : `تمت إضافة "${product.name}" إلى السلة`,
    );
    setTimeout(() => {
      setToastProduct((prev) => (prev?.includes(product.name) ? null : prev));
    }, 3200);
  };

  const openQuickView = (product: StoreProductCard) => {
    setModalQty(1);
    setQuickViewProduct(product);
  };

  if (products.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <p className="text-sm text-slate-400">لا توجد منتجات متاحة حالياً، تابعنا قريباً.</p>
      </section>
    );
  }

  return (
    <div dir="rtl" className="relative w-full bg-ink text-slate-100">
      <section id="section-all" aria-labelledby="all-products-title" className="relative scroll-mt-24 py-16 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(750px circle at 50% 0%, color-mix(in oklab, var(--color-gold) 6%, transparent), transparent 60%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-xs font-bold text-gold">
                <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
                <span>تشكيلة MAGIC HERBAL المختارة</span>
              </div>

              <h2 id="all-products-title" className="text-2xl font-extrabold text-white sm:text-4xl">
                اكتشف <span className="gold-text">جميع منتجات العناية</span>
              </h2>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                تصفّح أحدث تركيبات العناية بالوجه والجسم والزيوت الطبيعية، أو انتقل مباشرة إلى القسم المناسب لروتين بشرتك.
              </p>
            </div>

            <Link
              href="/search"
              title="تصفّح كل منتجات المتجر"
              className="inline-flex items-center gap-2 rounded-xl border border-azure/40 bg-navy/60 px-5 py-3 text-sm font-bold text-azure transition-all duration-200 hover:-translate-y-0.5 hover:border-azure hover:bg-leaf-soft hover:text-azure"
            >
              <span>زيارة المتجر الكامل</span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <div
            role="tablist"
            aria-label="تصفية المنتجات حسب القسم"
            className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-surface p-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                onClick={() => {
                  setActiveTab("all");
                  setShowAllProducts(false);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                  activeTab === "all" ? "gold-btn text-ink" : "text-slate-300 hover:bg-navy hover:text-azure"
                }`}
              >
                <LayoutGrid aria-hidden="true" className="h-4 w-4" />
                <span>الكل ({formatNumber(products.length)})</span>
              </button>

              {tabs.map((cat) => {
                const isActive = activeTab === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(cat.slug)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                      isActive ? "gold-btn text-ink" : "text-slate-300 hover:bg-navy hover:text-azure"
                    }`}
                  >
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            <span className="hidden px-3 text-xs text-slate-400 xl:inline" aria-live="polite">
              عرض <strong className="text-gold">{formatNumber(visibleAllProducts.length)}</strong> من أصل{" "}
              {formatNumber(filteredProducts.length)} منتج
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleAllProducts.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={i < 4}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={openQuickView}
              />
            ))}
          </div>

          {activeTab === "all" && products.length > INITIAL_VISIBLE && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllProducts((prev) => !prev)}
                aria-expanded={showAllProducts}
                className="inline-flex items-center gap-2.5 rounded-xl border border-gold/40 bg-surface-2 px-7 py-3.5 text-sm font-bold text-gold transition-all duration-200 hover:-translate-y-0.5 hover:border-azure hover:bg-navy hover:text-azure"
              >
                {showAllProducts ? (
                  <>
                    <span>عرض منتجات أقل</span>
                    <ChevronUp aria-hidden="true" className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <span>عرض جميع المنتجات ({formatNumber(products.length)} منتج)</span>
                    <ChevronDown aria-hidden="true" className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      {categorySections.map(({ category, items }, index) => {
        const isEven = index % 2 === 1;
        const headingId = `section-${category.slug}-title`;
        return (
          <section
            key={category.slug}
            id={`section-${category.slug}`}
            aria-labelledby={headingId}
            className={`relative border-t border-white/[0.06] py-16 sm:py-20 ${isEven ? "bg-ink-soft" : "bg-ink"}`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isEven
                  ? "radial-gradient(650px circle at 15% 15%, color-mix(in oklab, var(--color-leaf) 10%, transparent), transparent 60%)"
                  : "radial-gradient(650px circle at 85% 15%, color-mix(in oklab, var(--color-gold) 6%, transparent), transparent 60%)",
              }}
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 flex flex-col justify-between gap-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 sm:p-7 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4 sm:items-center">
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gold/35 bg-gold/10 text-gold shadow-gold-glow sm:h-16 sm:w-16">
                    {category.thumb ? (
                      <Image
                        src={category.thumb}
                        alt={`قسم ${category.name}`}
                        title={category.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <LayoutGrid aria-hidden="true" className="h-7 w-7" />
                    )}
                    <span className="absolute -top-0.5 -right-0.5 z-10 flex h-6 min-w-6 items-center justify-center rounded-full border border-gold/50 bg-ink px-1.5 font-mono text-[10px] font-black text-gold">
                      {formatNumber(index + 1).padStart(2, "٠")}
                    </span>
                  </div>

                  <div>
                    <span className="rounded-full border border-azure/35 bg-azure/10 px-3 py-0.5 text-[11px] font-bold text-azure">
                      {formatNumber(category.productCount)} منتج
                    </span>
                    <h2 id={headingId} className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                      {category.name}
                    </h2>
                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
                      تسوّق أفضل منتجات {category.name} بأسعار مميزة وتوصيل لحد باب البيت.
                    </p>
                  </div>
                </div>

                <Link
                  href={`/category/${category.slug}`}
                  title={`عرض كل منتجات ${category.name}`}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gold/40 bg-surface-2 px-6 py-3.5 text-sm font-bold text-gold transition-all duration-200 hover:-translate-y-0.5 hover:border-azure hover:bg-navy hover:text-azure"
                >
                  <span>عرض كامل القسم</span>
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>

              {items.length < MIN_MARQUEE_ITEMS ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={(p) => handleAddToCart(p, 1)}
                      onQuickView={openQuickView}
                    />
                  ))}
                </div>
              ) : null}
            </div>
            {items.length >= MIN_MARQUEE_ITEMS ? (
              <CategoryMarquee
                items={items}
                label={`منتجات ${category.name}`}
                renderItem={(product) => (
                  <ProductCard product={product} onAddToCart={(p) => handleAddToCart(p, 1)} onQuickView={openQuickView} />
                )}
              />
            ) : null}
          </section>
        );
      })}

      {quickViewProduct && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-fg/50 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
            className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-gold/35 bg-ink-soft shadow-hero md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              aria-label="إغلاق المعاينة"
              className="absolute top-4 left-4 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-ink/85 text-slate-300 transition-colors hover:border-azure hover:bg-navy hover:text-azure"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative min-h-[300px] bg-surface-2">
              {quickViewProduct.image ? (
                <Image
                  src={quickViewProduct.image}
                  alt={quickViewProduct.name}
                  title={quickViewProduct.name}
                  fill
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                {quickViewProduct.category ? (
                  <span className="text-xs font-bold text-azure">{quickViewProduct.category.name}</span>
                ) : null}

                <h3 id="quick-view-title" className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
                  {quickViewProduct.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-2.5 border-y border-white/10 py-3.5">
                  <span className="gold-text text-3xl font-black">{formatEGPAmount(quickViewProduct.price)}</span>
                  <span className="text-sm font-bold text-gold">ج.م</span>
                  {quickViewProduct.compareAtPrice ? (
                    <span className="text-sm text-slate-500 line-through">
                      {formatEGPAmount(quickViewProduct.compareAtPrice)} ج.م
                    </span>
                  ) : null}
                </div>

                {quickViewProduct.excerpt ? (
                  <p className="mt-4 text-sm leading-relaxed text-slate-300">{quickViewProduct.excerpt}</p>
                ) : null}

                <Link
                  href={`/p/${quickViewProduct.slug}`}
                  title={`تفاصيل ${quickViewProduct.name}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-azure hover:text-gold"
                >
                  <span>عرض التفاصيل الكاملة</span>
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-xl border border-white/15 bg-ink">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      className="flex h-11 w-10 items-center justify-center text-slate-300 hover:text-azure"
                      aria-label="تقليل الكمية"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white" aria-live="polite">
                      {formatNumber(modalQty)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => q + 1)}
                      className="flex h-11 w-10 items-center justify-center text-slate-300 hover:text-azure"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!quickViewProduct.inStock}
                    onClick={() => {
                      if (quickViewProduct.hasVariants) {
                        router.push(`/p/${quickViewProduct.slug}`);
                        return;
                      }
                      add({
                        productId: quickViewProduct.id,
                        variantId: null,
                        qty: modalQty,
                        slug: quickViewProduct.slug,
                        name: quickViewProduct.name,
                        image: quickViewProduct.image,
                        unitPrice: quickViewProduct.price,
                        variantLabel: null,
                      });
                      handleAddToCart(quickViewProduct, modalQty);
                      setQuickViewProduct(null);
                    }}
                    className="gold-btn flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-ink transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-50"
                  >
                    <ShoppingBag aria-hidden="true" className="h-4 w-4" />
                    <span>
                      أضف للسلة • {formatEGPAmount(quickViewProduct.price * modalQty)} ج.م
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Truck aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
                    شحن سريع لجميع المحافظات
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-azure" />
                    منتج أصلي مضمون
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toastProduct && (
        <div
          dir="rtl"
          role="status"
          className="fixed bottom-6 left-6 z-[85] flex items-center gap-3 rounded-2xl border border-gold/45 bg-surface/95 px-5 py-3.5 text-sm text-white shadow-card backdrop-blur-md"
        >
          <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
          <span className="line-clamp-1 font-semibold">{toastProduct}</span>
          <Link
            href="/cart"
            title="سلة التسوق"
            className="me-2 rounded-lg bg-gold/15 px-3 py-1 text-xs font-bold text-gold transition-colors hover:bg-navy hover:text-azure"
          >
            عرض السلة
          </Link>
        </div>
      )}
    </div>
  );
}
