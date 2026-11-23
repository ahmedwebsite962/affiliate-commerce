"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Eye,
  Heart,
  Star,
  Check,
  Sparkles,
} from "lucide-react";
import type { Product } from "@/data/mockProducts";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

export default function ProductCard({
  product,
  onAddToCart,
  onQuickView,
}: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const discountPercent =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : null;

  const handleAdd = () => {
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-b from-[#121218] to-[#0B0B0F] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F5BD02]/45 hover:shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_28px_rgba(245,189,2,0.1)]">
      {/* خط لمعان ذهبي علوي يظهر مع الـ Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 z-20 h-[1px] bg-gradient-to-r from-transparent via-[#F5BD02]/80 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* حاوية الصورة */}
      <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#0E0E13]">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full focus:outline-none"
        >
          {!imgError ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-108"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#16161E] via-[#0E1320] to-[#09090D] p-6 text-center">
              <Sparkles className="h-9 w-9 text-[#F5BD02]/70" />
              <span className="text-xs font-bold tracking-widest text-[#F5BD02]/80">
                MAGIC PARTNERS
              </span>
            </div>
          )}
        </Link>

        {/* تدرج سفلي ناعم لدمج الصورة مع الكارت */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#111117] via-[#111117]/35 to-transparent"
        />

        {/* الشارات العلوية يمين (التصنيف/التميز + نسبة الخصم بالذهبي والسماوي) */}
        <div className="absolute top-3 right-3 z-10 flex flex-col items-start gap-1.5">
          {product.badge && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F5BD02]/45 bg-[#08080A]/85 px-3 py-1 text-[10px] font-bold text-[#F5BD02] backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              <span>{product.badge}</span>
            </span>
          )}
          {discountPercent && (
            <span className="rounded-full border border-[#00A2FF]/45 bg-[#0B1D3A]/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#00A2FF] backdrop-blur-sm">
              خصم {discountPercent}%
            </span>
          )}
        </div>

        {/* أزرار التفاعل العلوية يسار (المفضلة بالذهبي + المعاينة السريعة) */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setIsWishlisted((prev) => !prev)}
            aria-label="إضافة للمفضلة"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-sm transition-all duration-200 ${
              isWishlisted
                ? "border-[#F5BD02] bg-[#F5BD02]/20 text-[#F5BD02] shadow-[0_0_16px_rgba(245,189,2,0.35)]"
                : "border-white/15 bg-[#08080A]/75 text-slate-200 hover:border-[#F5BD02] hover:bg-[#171308] hover:text-[#F5BD02]"
            }`}
          >
            <Heart
              className={`h-4 w-4 transition-transform duration-200 ${
                isWishlisted ? "scale-110 fill-[#F5BD02]" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label="معاينة سريعة للمنتج"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#08080A]/75 text-slate-200 backdrop-blur-sm transition-all duration-200 hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF]"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* شريط الحجم ونوع البشرة أسفل الصورة */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2">
          <span className="rounded-lg border border-white/10 bg-[#08080A]/80 px-2.5 py-1 text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
            {product.size}
          </span>
          <span className="truncate rounded-lg border border-white/10 bg-[#08080A]/80 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-sm">
            {product.skinType}
          </span>
        </div>
      </div>

      {/* تفاصيل المنتج */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* التصنيف + التقييم */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <Link
            href={`/categories/${product.categorySlug}`}
            className="font-semibold text-[#00A2FF] transition-colors hover:text-[#F5BD02]"
          >
            {product.categoryName}
          </Link>

          <div className="inline-flex items-center gap-1 text-slate-300">
            <Star className="h-3.5 w-3.5 fill-[#F5BD02] text-[#F5BD02]" />
            <span className="font-bold text-white">{product.rating.toFixed(1)}</span>
            <span className="text-slate-500">({product.reviewsCount})</span>
          </div>
        </div>

        {/* اسم المنتج والوصف المختصر */}
        <Link
          href={`/products/${product.slug}`}
          className="mt-2.5 block focus:outline-none"
        >
          <h3 className="line-clamp-1 text-base font-extrabold text-white transition-colors duration-200 group-hover:text-[#F5BD02]">
            {product.name}
          </h3>
          <p className="mt-1 line-clamp-2 min-h-[2.4rem] text-xs leading-relaxed text-slate-400">
            {product.subtitle}
          </p>
        </Link>

        {/* السعر وزر الإضافة للسلة */}
        <div className="mt-auto pt-4">
          <div className="mb-3.5 flex items-baseline justify-between gap-2 border-t border-white/[0.07] pt-3.5">
            <div className="flex items-baseline gap-2">
              <span className="gold-text text-xl font-black">
                {product.price.toLocaleString("en-US")}
              </span>
              <span className="text-xs font-bold text-[#F5BD02]">ج.م</span>

              {product.oldPrice && (
                <span className="text-xs text-slate-500 line-through">
                  {product.oldPrice.toLocaleString("en-US")} ج.م
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              متوفر
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all duration-200 sm:text-sm ${
              justAdded
                ? "border border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                : "border border-[#F5BD02]/45 bg-[#F5BD02]/10 text-[#F5BD02] hover:border-[#00A2FF] hover:bg-[#0B1D3A] hover:text-[#00A2FF] hover:shadow-[0_0_24px_rgba(0,162,255,0.2)]"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                <span>تمت الإضافة للسلة</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>أضف إلى السلة</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}