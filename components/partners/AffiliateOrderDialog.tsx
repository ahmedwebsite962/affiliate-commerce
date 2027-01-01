"use client";

import Image from "next/image";
import Link from "next/link";
import { forwardRef, useImperativeHandle, useMemo, useRef, useState, useTransition } from "react";
import { CheckCircle2, Loader2, Minus, Plus, Send, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, fieldClass } from "@/components/ui/input";
import type { CatalogItem } from "@/lib/affiliates/catalog";
import { placeAffiliateOrderAction } from "@/lib/affiliates/order-actions";
import { MAX_QTY_PER_LINE } from "@/lib/cart/limits";
import { applyRateBp, egpToPiasters, formatEGP } from "@/lib/money";
import { normalizeDigits } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

export type ShippingChoice = { governorate: string; price: number };
export type AffiliateOrderDialogHandle = { open: () => void };

type Errors = Record<string, string | undefined>;

function parseEgp(raw: string): number | null {
  const n = Number(normalizeDigits(raw).replace(/[,٫]/, "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** "Add an order for a customer": the affiliate fills in the customer and confirms; the order goes to EasyOrders right away. */
export const AffiliateOrderDialog = forwardRef<AffiliateOrderDialogHandle, { item: CatalogItem; shipping: ShippingChoice[] }>(
  function AffiliateOrderDialog({ item, shipping }, ref) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [key, setKey] = useState<string>("");
    const [variantId, setVariantId] = useState<string>(item.variants.find((v) => v.inStock)?.id ?? "");
    const [qty, setQty] = useState(1);
    const variant = item.variants.find((v) => v.id === variantId) ?? null;
    const storeUnit = variant?.price ?? item.price;
    const [sellPrice, setSellPrice] = useState(String(storeUnit / 100));
    const [governorate, setGovernorate] = useState("");
    const [errors, setErrors] = useState<Errors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const [pending, start] = useTransition();

    useImperativeHandle(ref, () => ({
      open: () => {
        if (!key || done) {
          setKey(crypto.randomUUID());
          setDone(null);
        }
        setFormError(null);
        dialogRef.current?.showModal();
      },
    }));

    const close = () => {
      dialogRef.current?.close();
      if (done) {
        setDone(null);
        setKey("");
        setQty(1);
        setGovernorate("");
      }
    };

    const summary = useMemo(() => {
      const sellEgp = parseEgp(sellPrice);
      const sellUnit = sellEgp === null ? null : egpToPiasters(sellEgp);
      const ship = shipping.find((s) => s.governorate === governorate)?.price ?? null;
      const commission = applyRateBp(storeUnit * qty, item.rateBp);
      const markup = sellUnit !== null && sellUnit > storeUnit ? (sellUnit - storeUnit) * qty : 0;
      return {
        sellUnit,
        belowStore: sellUnit !== null && sellUnit < storeUnit,
        goods: sellUnit === null ? null : sellUnit * qty,
        ship,
        total: sellUnit === null || ship === null ? null : sellUnit * qty + ship,
        commission,
        markup,
      };
    }, [sellPrice, governorate, shipping, storeUnit, qty, item.rateBp]);

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      setErrors({});
      setFormError(null);
      start(async () => {
        const res = await placeAffiliateOrderAction({
          idempotencyKey: key,
          productId: item.id,
          variantId,
          qty,
          fullName: String(fd.get("fullName") ?? ""),
          phone: String(fd.get("phone") ?? ""),
          phoneAlt: String(fd.get("phoneAlt") ?? ""),
          governorate,
          address: String(fd.get("address") ?? ""),
          note: String(fd.get("note") ?? ""),
          sellPrice,
        }).catch(() => null);
        if (!res) return setFormError("حصلت مشكلة في الاتصال. حاول تاني، ولو اتكررت كلّم الإدارة قبل ما تعيد الطلب.");
        if (!res.ok) {
          setErrors(res.fieldErrors ?? {});
          return setFormError(res.message);
        }
        setDone(res.orderNumber);
      });
    };

    const err = (name: string) => (errors[name] ? { "aria-invalid": true as const, "aria-describedby": `${item.id}-${name}-error` } : {});
    const fid = (name: string) => `${item.id}-${name}`;

    return (
      <dialog
        ref={dialogRef}
        aria-labelledby={fid("title")}
        onClose={() => done && close()}
        className="m-auto max-h-[92vh] w-[min(40rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-gold/30 bg-surface-2 p-0 text-slate-200 shadow-card backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
      >
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/[0.07] bg-surface-2 p-4">
          {item.image ? (
            <Image src={item.image} alt={item.name} title={item.name} width={48} height={48} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 id={fid("title")} className="text-base font-extrabold text-white">إضافة طلب لعميل</h2>
            <p className="line-clamp-1 text-xs text-slate-400">{item.name}</p>
          </div>
          <button type="button" onClick={close} aria-label="إغلاق" title="إغلاق" className="rounded-lg p-2 text-slate-400 hover:bg-navy hover:text-azure">
            <X className="h-5 w-5" />
          </button>
        </div>

        {done ? (
          <div role="status" className="space-y-4 p-6 text-center">
            <CheckCircle2 aria-hidden="true" className="mx-auto h-14 w-14 text-success" />
            <p className="text-lg font-extrabold text-white">اتسجّل الطلب رقم {done}</p>
            <p className="text-sm text-slate-300">الطلب وصل للإدارة واتبعت للشحن. هتلاقيه في جدول طلباتك في &quot;لوحتي&quot; وتتابع حالته من هناك.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/dashboard" title="لوحتي" className="gold-btn inline-flex h-11 items-center rounded-xl px-5 text-sm font-bold text-ink">
                افتح لوحتي
              </Link>
              <Button variant="ghost" onClick={close}>تمام</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5 p-5">
            <fieldset disabled={pending} className="space-y-4">
              <legend className="mb-2 text-sm font-extrabold text-gold">الطلب</legend>
              {item.variants.length ? (
                <Field id={fid("variant")} label="النوع" error={errors.variantId}>
                  <Select
                    id={fid("variant")}
                    value={variantId}
                    onChange={(e) => {
                      setVariantId(e.target.value);
                      const v = item.variants.find((x) => x.id === e.target.value);
                      if (v) setSellPrice(String(v.price / 100));
                    }}
                  >
                    {item.variants.map((v) => (
                      <option key={v.id} value={v.id} disabled={!v.inStock}>
                        {v.label} — {formatEGP(v.price)}{v.inStock ? "" : " (خلص)"}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id={fid("qty")} label="عدد القطع" error={errors.qty}>
                  <div className="flex h-12 items-center rounded-xl border border-white/10 bg-ink/90">
                    <button type="button" aria-label="زوّد قطعة" onClick={() => setQty((q) => Math.min(MAX_QTY_PER_LINE, q + 1))} className="flex h-full w-12 items-center justify-center text-slate-300 hover:text-azure">
                      <Plus className="h-4 w-4" />
                    </button>
                    <input
                      id={fid("qty")}
                      inputMode="numeric"
                      value={qty}
                      onChange={(e) => {
                        const n = Number(normalizeDigits(e.target.value));
                        if (Number.isInteger(n)) setQty(Math.min(MAX_QTY_PER_LINE, Math.max(1, n)));
                      }}
                      className="h-full min-w-0 flex-1 bg-transparent text-center text-base font-bold text-white focus:outline-none"
                    />
                    <button type="button" aria-label="قلّل قطعة" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-full w-12 items-center justify-center text-slate-300 hover:text-azure">
                      <Minus className="h-4 w-4" />
                    </button>
                  </div>
                </Field>
                <Field
                  id={fid("sellPrice")}
                  label="سعر البيع للقطعة (ج.م)"
                  error={errors.sellPrice ?? (summary.belowStore ? "مينفعش أقل من سعر المتجر." : undefined)}
                  hint={`سعر المتجر ${formatEGP(storeUnit)}. لو بعت بأكتر، الزيادة ليك.`}
                >
                  <Input id={fid("sellPrice")} inputMode="decimal" dir="ltr" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} {...err("sellPrice")} />
                </Field>
              </div>
            </fieldset>

            <fieldset disabled={pending} className="space-y-4">
              <legend className="mb-2 text-sm font-extrabold text-gold">بيانات العميل</legend>
              <Field id={fid("fullName")} label="اسم العميل بالكامل" error={errors.fullName}>
                <Input id={fid("fullName")} name="fullName" autoComplete="off" required maxLength={80} {...err("fullName")} />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id={fid("phone")} label="موبايل العميل" error={errors.phone}>
                  <Input id={fid("phone")} name="phone" inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx" required {...err("phone")} />
                </Field>
                <Field id={fid("phoneAlt")} label="موبايل تاني (اختياري)" error={errors.phoneAlt}>
                  <Input id={fid("phoneAlt")} name="phoneAlt" inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx" {...err("phoneAlt")} />
                </Field>
              </div>
              <Field id={fid("governorate")} label="المحافظة" error={errors.governorate}>
                <Select id={fid("governorate")} value={governorate} onChange={(e) => setGovernorate(e.target.value)} required {...err("governorate")}>
                  <option value="">اختار المحافظة</option>
                  {shipping.map((s) => (
                    <option key={s.governorate} value={s.governorate}>
                      {s.governorate} — شحن {formatEGP(s.price)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id={fid("address")} label="العنوان بالتفصيل" error={errors.address} hint="المنطقة، الشارع، رقم العمارة والدور، وعلامة مميزة">
                <textarea id={fid("address")} name="address" rows={3} required maxLength={300} className={cn(fieldClass, "h-auto py-3")} {...err("address")} />
              </Field>
              <Field id={fid("note")} label="ملاحظة للشحن (اختياري)" error={errors.note}>
                <Input id={fid("note")} name="note" maxLength={300} placeholder="مثلاً: يتصل قبل ما يوصل" />
              </Field>
            </fieldset>

            <dl className="space-y-1.5 rounded-xl border border-white/[0.07] bg-ink/60 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">المنتج ({qty} × {summary.sellUnit === null ? "—" : formatEGP(summary.sellUnit)})</dt>
                <dd className="font-semibold text-white">{summary.goods === null ? "—" : formatEGP(summary.goods)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-slate-400"><Truck aria-hidden="true" className="h-3.5 w-3.5" /> الشحن</dt>
                <dd className="font-semibold text-white">{summary.ship === null ? "اختار المحافظة" : formatEGP(summary.ship)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-white/[0.07] pt-1.5">
                <dt className="font-bold text-slate-200">العميل هيدفع عند الاستلام</dt>
                <dd className="font-extrabold text-white">{summary.total === null ? "—" : formatEGP(summary.total)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-gold">ربحك</dt>
                <dd className="font-extrabold text-gold">
                  {formatEGP(summary.commission + summary.markup)}
                  <span className="ms-1 text-[11px] font-normal text-slate-400">
                    (عمولة {formatEGP(summary.commission)}{summary.markup ? ` + زيادة ${formatEGP(summary.markup)}` : ""})
                  </span>
                </dd>
              </div>
            </dl>

            {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" disabled={pending} onClick={close}>إلغاء</Button>
              <Button type="submit" disabled={pending || summary.belowStore || !key}>
                {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
                تأكيد الطلب
              </Button>
            </div>
            <p className="text-center text-[11px] text-slate-500">بالتأكيد، الطلب بيتسجّل باسمك وبيتبعت للشحن على طول. راجع بيانات العميل كويس.</p>
          </form>
        )}
      </dialog>
    );
  },
);
