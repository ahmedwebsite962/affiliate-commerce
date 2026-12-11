"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Loader2, ShieldCheck, Truck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, fieldClass } from "@/components/ui/input";
import { useCart } from "@/lib/cart/store";
import { placeOrderAction } from "@/lib/checkout/actions";
import { formatEGPAmount, formatNumber } from "@/lib/money";
import { issueText, useServerPricedCart } from "./CartView";

type ShippingOption = { governorate: string; price: number };

export function CheckoutForm({ shipping }: { shipping: ShippingOption[] }) {
  const router = useRouter();
  const { clear } = useCart();
  const { lines, priced, pending: pricing } = useServerPricedCart();
  const [governorate, setGovernorate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, startSubmit] = useTransition();
  const idempotencyRef = useRef<string | null>(null);

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center">
        <h2 className="text-xl font-extrabold text-white">سلتك فاضية</h2>
        <Link href="/" title="تسوّق المنتجات" className={`${buttonVariants({ size: "lg" })} mt-6`}>
          تسوّق الآن
        </Link>
      </div>
    );
  }

  const shippingPrice = shipping.find((s) => s.governorate === governorate)?.price ?? null;
  const subtotal = priced?.subtotal ?? null;
  const total = subtotal !== null && shippingPrice !== null ? subtotal + shippingPrice : null;
  const hasIssues = (priced?.issues.length ?? 0) > 0;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    idempotencyRef.current ??= crypto.randomUUID();
    const input = {
      idempotencyKey: idempotencyRef.current,
      fullName: String(fd.get("fullName") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      phoneAlt: String(fd.get("phoneAlt") ?? ""),
      governorate: String(fd.get("governorate") ?? ""),
      address: String(fd.get("address") ?? ""),
      note: String(fd.get("note") ?? ""),
      website: String(fd.get("website") ?? ""),
      lines: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })),
    };
    setErrors({});
    startSubmit(async () => {
      // Same idempotency key on retry, so a second click can never create a second order.
      const res = await placeOrderAction(input).catch(() => null);
      if (!res) {
        setErrors({ form: "حصلت مشكلة في الاتصال. حاول تاني بعد شوية، ولو اتكررت كلمنا على واتساب." });
        return;
      }
      if (res.ok) {
        clear();
        router.replace(`/order/${res.orderId}/success`);
        return;
      }
      if (res.code === "invalid") setErrors(res.fieldErrors);
      else if (res.code === "cart_issues") setErrors({ form: "في منتجات في السلة محتاجة مراجعة. ارجع للسلة وعدّلها." });
      else setErrors({ form: res.message });
    });
  }

  const err = (k: string) => errors[k];
  const aria = (k: string) => (err(k) ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <fieldset disabled={submitting} className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 lg:col-span-3">
        <legend className="sr-only">بيانات التوصيل</legend>
        <h2 className="text-lg font-extrabold text-white">بيانات التوصيل</h2>
        <Field id="fullName" label="الاسم بالكامل" error={err("fullName")}>
          <Input id="fullName" name="fullName" autoComplete="name" required {...aria("fullName")} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="phone" label="رقم الموبايل" error={err("phone")}>
            <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01xxxxxxxxx" required {...aria("phone")} />
          </Field>
          <Field id="phoneAlt" label="رقم موبايل تاني (اختياري)" error={err("phoneAlt")}>
            <Input id="phoneAlt" name="phoneAlt" type="tel" inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx" {...aria("phoneAlt")} />
          </Field>
        </div>
        <Field id="governorate" label="المحافظة" error={err("governorate")}>
          <Select id="governorate" name="governorate" required value={governorate} onChange={(e) => setGovernorate(e.target.value)} {...aria("governorate")}>
            <option value="" disabled>
              اختر المحافظة
            </option>
            {shipping.map((s) => (
              <option key={s.governorate} value={s.governorate}>
                {s.governorate} — شحن {formatEGPAmount(s.price)} ج.م
              </option>
            ))}
          </Select>
        </Field>
        <Field id="address" label="العنوان بالتفصيل" error={err("address")} hint="المنطقة، الشارع، رقم العمارة والدور، وعلامة مميزة">
          <textarea id="address" name="address" rows={3} required autoComplete="street-address" className={`${fieldClass} h-auto py-3`} {...aria("address")} />
        </Field>
        <Field id="note" label="ملاحظات (اختياري)" error={err("note")}>
          <textarea id="note" name="note" rows={2} className={`${fieldClass} h-auto py-3`} />
        </Field>
        <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">لا تملأ هذا الحقل</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </fieldset>

      <aside className="h-fit space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5 lg:sticky lg:top-28 lg:col-span-2" aria-label="ملخص الطلب" aria-busy={pricing}>
        <h2 className="text-lg font-extrabold text-white">ملخص الطلب</h2>
        <ul className="space-y-3">
          {lines.map((l) => {
            const p = priced?.lines.find((x) => x.productId === l.productId && x.variantId === l.variantId);
            const issue = priced?.issues.find((i) => i.productId === l.productId);
            return (
              <li key={`${l.productId}:${l.variantId ?? ""}`} className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {l.image ? <Image src={l.image} alt={l.name} title={l.name} fill sizes="56px" className="object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold text-white">{l.name}</p>
                  <p className="text-xs text-slate-400">
                    {l.variantLabel ? `${l.variantLabel} · ` : ""}الكمية {formatNumber(l.qty)}
                  </p>
                  {issue ? <p className="text-xs text-warning">{issueText(issue.kind)}</p> : null}
                </div>
                <span className="text-sm font-bold text-white">{p ? `${formatEGPAmount(p.lineTotal)} ج.م` : "…"}</span>
              </li>
            );
          })}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between text-slate-300">
            <dt>المنتجات</dt>
            <dd className="font-bold text-white">{subtotal !== null ? `${formatEGPAmount(subtotal)} ج.م` : "…"}</dd>
          </div>
          <div className="flex justify-between text-slate-300">
            <dt>الشحن</dt>
            <dd className="font-bold text-white">{shippingPrice !== null ? `${formatEGPAmount(shippingPrice)} ج.م` : "اختر المحافظة"}</dd>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-base">
            <dt className="font-extrabold text-white">الإجمالي</dt>
            <dd className="font-black text-gold">{total !== null ? `${formatEGPAmount(total)} ج.م` : "—"}</dd>
          </div>
        </dl>
        <p className="flex items-center gap-2 text-xs text-slate-400">
          <Truck aria-hidden="true" className="h-4 w-4 text-azure" /> الدفع عند الاستلام
        </p>
        {err("form") || err("lines") ? (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
            {err("form") ?? err("lines")}
          </p>
        ) : null}
        {hasIssues ? (
          <Link href="/cart" title="راجع السلة" className="block text-center text-xs font-semibold text-warning underline">
            راجع السلة
          </Link>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={submitting || pricing || !priced || hasIssues}>
          {submitting ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ShieldCheck aria-hidden="true" className="h-4 w-4" />}
          {submitting ? "جاري تأكيد الطلب…" : "تأكيد الطلب"}
        </Button>
      </aside>
    </form>
  );
}
