"use client";

import { useState } from "react";
import { CheckCircle2, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import type { StoreVariant } from "@/lib/catalog/types";
import { discountPercent, formatEGPAmount, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCart } from "@/lib/cart/store";
import Link from "next/link";

type Props = {
  productId: string;
  slug: string;
  image: string | null;
  name: string;
  price: number;
  compareAtPrice: number | null;
  inStock: boolean;
  variants: StoreVariant[];
};

/** Price, variant picker, quantity and add-to-cart. Cart persistence arrives in Phase 3. */
export function ProductPurchase({ productId, slug, image, name, price, compareAtPrice, inStock, variants }: Props) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const unit = variant?.price ?? price;
  const compareAt = variant ? variant.compareAtPrice : compareAtPrice;
  const available = variant ? variant.inStock : inStock;
  const discount = discountPercent(unit, compareAt);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-3 border-y border-white/10 py-4">
        <span className="gold-text text-4xl font-black">{formatEGPAmount(unit)}</span>
        <span className="text-base font-bold text-gold">ج.م</span>
        {compareAt ? (
          <span className="text-base text-slate-500 line-through">
            <span className="sr-only">السعر قبل الخصم </span>
            {formatEGPAmount(compareAt)} ج.م
          </span>
        ) : null}
        {discount ? (
          <span className="rounded-full border border-azure/45 bg-navy/90 px-3 py-1 text-xs font-extrabold text-azure">
            وفّر {formatNumber(discount)}٪
          </span>
        ) : null}
      </div>

      {variants.length > 0 ? (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-white">اختر النوع</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={v.id === variantId}
                disabled={!v.inStock}
                className={cn(
                  "rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-40",
                  v.id === variantId
                    ? "border-gold bg-gold/15 text-gold"
                    : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-azure hover:text-azure",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-xl border border-white/15 bg-ink">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex h-12 w-11 items-center justify-center text-slate-300 hover:text-azure"
            aria-label="تقليل الكمية"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-9 text-center text-base font-bold text-white" aria-live="polite">
            {formatNumber(qty)}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            className="flex h-12 w-11 items-center justify-center text-slate-300 hover:text-azure"
            aria-label="زيادة الكمية"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={!available}
          onClick={() => {
            add({
              productId,
              variantId: variant?.id ?? null,
              qty,
              slug,
              name,
              image,
              unitPrice: unit,
              variantLabel: variant?.label ?? null,
            });
            setAdded(true);
            setTimeout(() => setAdded(false), 2200);
          }}
          className="gold-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-ink transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-50 sm:text-base"
        >
          {added ? <CheckCircle2 className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
          <span>
            {!available ? "غير متوفر حالياً" : added ? "تمت الإضافة للسلة" : `أضف للسلة • ${formatEGPAmount(unit * qty)} ج.م`}
          </span>
        </button>
      </div>
      {added ? (
        <Link href="/cart" title="عرض سلة التسوق" className="inline-flex text-sm font-bold text-azure hover:text-gold">
          عرض السلة وإتمام الطلب ←
        </Link>
      ) : null}
      <p className="sr-only" aria-live="polite">{added ? `تمت إضافة ${name} إلى السلة` : ""}</p>

      <ul className="grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
        <li className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <Truck aria-hidden="true" className="h-4 w-4 text-gold" /> شحن لجميع المحافظات
        </li>
        <li className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 text-azure" /> الدفع عند الاستلام
        </li>
      </ul>
    </div>
  );
}
