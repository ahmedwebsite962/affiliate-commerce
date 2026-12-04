"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart/store";
import { priceCartAction } from "@/lib/checkout/actions";
import type { PricedCart } from "@/lib/checkout/price-cart";
import { formatEGPAmount, formatNumber } from "@/lib/money";

/** Re-prices the local cart on the server whenever it changes. */
export function useServerPricedCart() {
  const { lines } = useCart();
  const [priced, setPriced] = useState<PricedCart | null>(null);
  const [pending, startTransition] = useTransition();
  const payload = useMemo(
    () => lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })),
    [lines],
  );
  const key = JSON.stringify(payload);

  useEffect(() => {
    if (payload.length === 0) return;
    startTransition(async () => {
      setPriced(await priceCartAction(payload));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures payload changes
  }, [key]);

  return { lines, priced: payload.length === 0 ? null : priced, pending };
}

export function issueText(kind: string): string {
  if (kind === "out_of_stock") return "الكمية المطلوبة غير متوفرة";
  if (kind === "variant_required") return "لازم تختار النوع من صفحة المنتج";
  return "المنتج ده مبقاش متاح";
}

export function CartView() {
  const { setQty, remove } = useCart();
  const { lines, priced, pending } = useServerPricedCart();

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center">
        <ShoppingBag aria-hidden="true" className="mx-auto h-12 w-12 text-gold" />
        <h2 className="mt-4 text-xl font-extrabold text-white">سلتك فاضية</h2>
        <p className="mt-2 text-sm text-slate-400">ابدأ التسوق وضيف المنتجات اللي تعجبك.</p>
        <Link href="/" title="تسوّق المنتجات" className={`${buttonVariants({ size: "lg" })} mt-6`}>
          تسوّق الآن
        </Link>
      </div>
    );
  }

  const pricedFor = (productId: string, variantId: string | null) =>
    priced?.lines.find((p) => p.productId === productId && p.variantId === variantId);
  const issueFor = (productId: string, variantId: string | null) =>
    priced?.issues.find((i) => i.productId === productId && ("variantId" in i ? i.variantId === variantId : true));
  const hasIssues = (priced?.issues.length ?? 0) > 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <ul className="space-y-3 lg:col-span-2" aria-busy={pending}>
        {lines.map((l) => {
          const p = pricedFor(l.productId, l.variantId);
          const issue = issueFor(l.productId, l.variantId);
          const unit = p?.unitPrice ?? l.unitPrice;
          return (
            <li key={`${l.productId}:${l.variantId ?? ""}`} className="flex gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <Link href={`/p/${l.slug}`} title={l.name} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface">
                {l.image ? <Image src={l.image} alt={l.name} title={l.name} fill sizes="96px" className="object-cover" /> : null}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Link href={`/p/${l.slug}`} title={l.name} className="line-clamp-2 text-sm font-bold text-white hover:text-gold">
                  {l.name}
                </Link>
                {l.variantLabel ? <span className="text-xs text-slate-400">{l.variantLabel}</span> : null}
                {issue ? (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                    <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" /> {issueText(issue.kind)}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center rounded-xl border border-white/15 bg-ink">
                    <button type="button" aria-label="تقليل الكمية" onClick={() => setQty(l.productId, l.variantId, l.qty - 1)} className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-azure">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white">{formatNumber(l.qty)}</span>
                    <button type="button" aria-label="زيادة الكمية" onClick={() => setQty(l.productId, l.variantId, l.qty + 1)} className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-azure">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-sm font-black text-gold">{formatEGPAmount(unit * l.qty)} ج.م</span>
                  <button type="button" onClick={() => remove(l.productId, l.variantId)} aria-label={`حذف ${l.name} من السلة`} className="text-slate-500 hover:text-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="h-fit space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5 lg:sticky lg:top-28" aria-label="ملخص السلة">
        <h2 className="text-lg font-extrabold text-white">ملخص الطلب</h2>
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>إجمالي المنتجات</span>
          <span className="font-bold text-white">{priced ? `${formatEGPAmount(priced.subtotal)} ج.م` : "…"}</span>
        </div>
        <p className="text-xs text-slate-500">الشحن بيتحسب حسب المحافظة في الخطوة الجاية. الدفع عند الاستلام.</p>
        {hasIssues ? (
          <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
            في منتجات محتاجة مراجعة قبل إتمام الطلب.
          </p>
        ) : null}
        <Link
          href="/checkout"
          aria-disabled={hasIssues || !priced}
          title="إتمام الطلب"
          className={`${buttonVariants({ size: "lg" })} w-full ${hasIssues || !priced ? "pointer-events-none opacity-50" : ""}`}
        >
          إتمام الطلب
        </Link>
      </aside>
    </div>
  );
}
