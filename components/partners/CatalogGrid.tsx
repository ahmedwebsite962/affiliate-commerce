"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { Check, ClipboardPlus, Copy, Download, FileText, Link2, Loader2, MessageCircle, Star } from "lucide-react";
import { createWhatsappRequestAction, toggleMyProductAction } from "@/lib/affiliates/actions";
import type { CatalogItem, SellingMethods } from "@/lib/affiliates/catalog";
import { AffiliateOrderDialog, type AffiliateOrderDialogHandle, type ShippingChoice } from "@/components/partners/AffiliateOrderDialog";
import { formatEGPAmount, formatRateBp } from "@/lib/money";
import { LockedLink } from "@/components/partners/LinkAccess";
import { cn } from "@/lib/utils";

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  return {
    copied,
    copy: async (key: string, text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(key);
        setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
      } catch {
        window.prompt("انسخ النص:", text);
      }
    },
  };
}

type CardContext = { methods: SellingMethods; shipping: ShippingChoice[] };

function CatalogCard({ item, onRemoved, ctx }: { item: CatalogItem; onRemoved?: (id: string) => void; ctx: CardContext }) {
  const orderRef = useRef<AffiliateOrderDialogHandle>(null);
  const [isMine, setIsMine] = useState(item.isMine);
  const [pending, start] = useTransition();
  const [waPending, startWa] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const { copied, copy } = useCopy();

  const toggle = () =>
    start(async () => {
      const res = await toggleMyProductAction(item.id);
      if (res.ok) {
        setIsMine(Boolean(res.isMine));
        if (!res.isMine) onRemoved?.(item.id);
      } else setMessage(res.message ?? "حصلت مشكلة.");
    });

  const whatsapp = () => {
    const tab = window.open("about:blank", "_blank");
    startWa(async () => {
      const res = await createWhatsappRequestAction({ productId: item.id });
      if (res.ok) {
        setMessage(`اتعمل الطلب ${res.ref}. كمّل بيانات العميل في واتساب.`);
        if (tab) tab.location.href = res.url;
        else window.location.href = res.url;
      } else {
        tab?.close();
        setMessage(res.message);
      }
    });
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
      <div className="relative aspect-square bg-surface">
        {item.image ? (
          <Image src={item.image} alt={item.name} title={item.name} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        ) : null}
        {!item.inStock ? (
          <span className="absolute start-3 top-3 rounded-full bg-danger/90 px-2.5 py-1 text-[11px] font-bold text-white">نفذت الكمية</span>
        ) : null}
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-pressed={isMine}
          aria-label={isMine ? `شيل ${item.name} من منتجاتي` : `ضيف ${item.name} لمنتجاتي`}
          title={isMine ? "شيل من منتجاتي" : "ضيف لمنتجاتي"}
          className={cn(
            "absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur",
            isMine ? "border-gold bg-gold text-ink" : "border-white/20 bg-ink/70 text-slate-200 hover:text-gold",
          )}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className={cn("h-4 w-4", isMine && "fill-current")} />}
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 text-sm font-bold text-white">{item.name}</h3>
        {item.sku ? <p className="text-[11px] text-slate-500" dir="ltr">SKU: {item.sku}</p> : null}
        <dl className="grid grid-cols-3 gap-2 rounded-xl bg-ink/60 p-2.5 text-center">
          <div>
            <dt className="text-[10px] text-slate-500">السعر</dt>
            <dd className="text-sm font-bold text-white">{formatEGPAmount(item.price)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-slate-500">العمولة</dt>
            <dd className="text-sm font-bold text-azure">{formatRateBp(item.rateBp)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-slate-500">ج.م / قطعة</dt>
            <dd className="text-sm font-black text-gold">{formatEGPAmount(item.commissionPerPiece)}</dd>
          </div>
        </dl>

        <div className="mt-auto grid grid-cols-2 gap-2">
          {ctx.methods.directOrder ? (
            <button
              type="button"
              onClick={() => orderRef.current?.open()}
              disabled={!item.inStock}
              title={item.inStock ? `أضف طلب لعميل: ${item.name}` : "المنتج خلص من المخزن"}
              className="gold-btn col-span-2 flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-bold text-ink disabled:opacity-50"
            >
              <ClipboardPlus aria-hidden="true" className="h-4 w-4" />
              {item.inStock ? "أضف طلب لعميل" : "نفذت الكمية"}
            </button>
          ) : null}
          {ctx.methods.whatsapp ? (
            <button
              type="button"
              onClick={whatsapp}
              disabled={waPending}
              className="col-span-2 flex h-10 items-center justify-center gap-2 rounded-xl bg-success/90 text-sm font-bold text-ink hover:bg-success disabled:opacity-60"
            >
              {waPending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <MessageCircle aria-hidden="true" className="h-4 w-4" />}
              اطلب عبر واتساب
            </button>
          ) : null}
          {item.link ? (
            <button
              type="button"
              onClick={() => copy("link", item.link!)}
              className="col-span-2 flex h-10 items-center justify-center gap-2 rounded-xl border border-gold/50 bg-gold/10 text-sm font-bold text-gold hover:bg-gold hover:text-ink"
            >
              {copied === "link" ? <Check aria-hidden="true" className="h-4 w-4" /> : <Link2 aria-hidden="true" className="h-4 w-4" />}
              {copied === "link" ? "اتنسخ اللينك" : "انسخ الرابط"}
            </button>
          ) : (
            <LockedLink previewLink={item.previewLink} productName={item.name} />
          )}
          <button
            type="button"
            onClick={() => copy("desc", `${item.name}\n\n${item.description ?? ""}`.trim())}
            className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:text-azure"
          >
            {copied === "desc" ? <Copy aria-hidden="true" className="h-3.5 w-3.5" /> : <FileText aria-hidden="true" className="h-3.5 w-3.5" />}
            {copied === "desc" ? "اتنسخ" : "انسخ الوصف"}
          </button>
          <details className="relative">
            <summary className="flex h-9 cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:text-azure">
              <Download aria-hidden="true" className="h-3.5 w-3.5" /> الصور
            </summary>
            <ul className="absolute bottom-11 end-0 z-10 w-44 space-y-1 rounded-xl border border-white/10 bg-surface-3 p-2 shadow-card">
              {item.images.map((src, i) => (
                <li key={src}>
                  <a href={src} target="_blank" rel="noopener" download title={`${item.name} — صورة ${i + 1}`} className="block rounded-lg px-2 py-1.5 text-xs text-slate-200 hover:bg-navy hover:text-azure">
                    صورة {i + 1}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>
        {message ? (
          <p role="status" className="text-xs text-slate-300">
            {message}
          </p>
        ) : null}
      </div>
      {ctx.methods.directOrder ? <AffiliateOrderDialog ref={orderRef} item={item} shipping={ctx.shipping} /> : null}
    </article>
  );
}

export function CatalogGrid({
  items,
  methods,
  shipping,
  removeOnUnstar = false,
}: {
  items: CatalogItem[];
  methods: SellingMethods;
  shipping: ShippingChoice[];
  removeOnUnstar?: boolean;
}) {
  const [list, setList] = useState(items);
  if (list.length === 0) {
    return <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center text-sm text-slate-400">مفيش منتجات هنا.</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((item) => (
        <CatalogCard
          key={item.id}
          item={item}
          ctx={{ methods, shipping }}
          onRemoved={removeOnUnstar ? (id) => setList((l) => l.filter((x) => x.id !== id)) : undefined}
        />
      ))}
    </div>
  );
}
