"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, Eye, Heart, Check, Sparkles } from "lucide-react";
import type { StoreProductCard } from "@/lib/catalog/types";
import { discountPercent, formatEGPAmount, formatNumber } from "@/lib/money";
import { useCart } from "@/lib/cart/store";
import { useTilt } from "@/lib/hooks/use-tilt";

interface ProductCardProps {
  product: StoreProductCard;
  onAddToCart?: (product: StoreProductCard) => void;
  onQuickView?: (product: StoreProductCard) => void;
  /** Eager-load the image (first row above the fold). */
  priority?: boolean;
}

export default function ProductCard({ product, onAddToCart, onQuickView, priority = false }: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { add } = useCart();
  const tilt = useTilt<HTMLElement>();

  const discount = discountPercent(product.price, product.compareAtPrice);
  const href = `/p/${product.slug}`;

  const handleAdd = () => {
    add({
      productId: product.id,
      variantId: null,
      qty: 1,
      slug: product.slug,
      name: product.name,
      image: product.image,
      unitPrice: product.price,
      variantLabel: null,
    });
    onAddToCart?.(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <article
      {...tilt}
      className="tilt group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-b from-surface-2 to-ink-soft transition-[translate,border-color,box-shadow] duration-300 hover:-translate-y-1.5 hover:border-gold/45 hover:shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_28px_rgba(245,189,2,0.1)]">
      <div aria-hidden="true" className="tilt-glare pointer-events-none absolute inset-0 z-30" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 z-20 h-[1px] bg-gradient-to-r from-transparent via-gold/80 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Image */}
      <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-surface">
        <Link href={href} title={product.name} className="block h-full w-full focus:outline-none">
          {product.image && !imgError ? (
            <Image
              src={product.image}
              alt={product.category ? `${product.name} — ${product.category.name}` : product.name}
              title={product.name}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 92vw"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-108"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-surface-3 via-[#0E1320] to-ink-soft p-6 text-center">
              <Sparkles aria-hidden="true" className="h-9 w-9 text-gold/70" />
              <span className="text-xs font-bold tracking-widest text-gold/80">MAGIC PARTNERS</span>
            </div>
          )}
        </Link>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface-2 via-surface-2/35 to-transparent"
        />

        {/* Badges */}
        <div className="absolute top-3 right-3 z-10 flex flex-col items-start gap-1.5">
          {discount ? (
            <span className="rounded-full border border-azure/45 bg-navy/90 px-2.5 py-0.5 text-[10px] font-extrabold text-azure backdrop-blur-sm">
              خصم {formatNumber(discount)}٪
            </span>
          ) : null}
          {!product.inStock ? (
            <span className="rounded-full border border-white/20 bg-ink/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-300 backdrop-blur-sm">
              نفدت الكمية
            </span>
          ) : null}
        </div>

        {/* Actions */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setIsWishlisted((prev) => !prev)}
            aria-label={isWishlisted ? "إزالة من المفضلة" : "إضافة للمفضلة"}
            aria-pressed={isWishlisted}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-sm transition-all duration-200 ${
              isWishlisted
                ? "border-gold bg-gold/20 text-gold shadow-[0_0_16px_rgba(245,189,2,0.35)]"
                : "border-white/15 bg-ink/75 text-slate-200 hover:border-gold hover:bg-[#171308] hover:text-gold"
            }`}
          >
            <Heart className={`h-4 w-4 transition-transform duration-200 ${isWishlisted ? "scale-110 fill-gold" : ""}`} />
          </button>

          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`معاينة سريعة: ${product.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-ink/75 text-slate-200 backdrop-blur-sm transition-all duration-200 hover:border-azure hover:bg-navy hover:text-azure"
            >
              <Eye className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {product.category ? (
          <Link
            href={`/category/${product.category.slug}`}
            title={`تسوّق ${product.category.name}`}
            className="self-start text-[11px] font-semibold text-azure transition-colors hover:text-gold"
          >
            {product.category.name}
          </Link>
        ) : null}

        <Link href={href} title={product.name} className="mt-2 block focus:outline-none">
          <h3 className="line-clamp-2 min-h-[2.75rem] text-sm leading-snug font-extrabold text-white transition-colors duration-200 group-hover:text-gold sm:text-base">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-4">
          <div className="mb-3.5 flex items-baseline justify-between gap-2 border-t border-white/[0.07] pt-3.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="gold-text text-xl font-black">{formatEGPAmount(product.price)}</span>
              <span className="text-xs font-bold text-gold">ج.م</span>
              {product.compareAtPrice ? (
                <span className="text-xs text-slate-500 line-through">
                  <span className="sr-only">السعر قبل الخصم </span>
                  {formatEGPAmount(product.compareAtPrice)} ج.م
                </span>
              ) : null}
            </div>

            {product.inStock ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                متوفر
              </span>
            ) : null}
          </div>

          {product.hasVariants ? (
            <Link
              href={href}
              title={`اختر النوع: ${product.name}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold/45 bg-gold/10 py-3 text-xs font-bold text-gold transition-all duration-200 hover:border-azure hover:bg-navy hover:text-azure sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>اختر النوع</span>
            </Link>
          ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
              justAdded
                ? "border border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                : "border border-gold/45 bg-gold/10 text-gold hover:border-azure hover:bg-navy hover:text-azure hover:shadow-[0_0_24px_rgba(0,162,255,0.2)]"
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
                <span>{product.inStock ? "أضف إلى السلة" : "غير متوفر حالياً"}</span>
              </>
            )}
          </button>
          )}
        </div>
      </div>
    </article>
  );
}
