"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, fieldClass } from "@/components/ui/input";
import { cancelWhatsappRequestAction, createWhatsappOrderAction, linkWhatsappOrderAction } from "@/lib/admin/actions/orders";
import { formatEGPAmount } from "@/lib/money";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

type Variant = { id: string; label: string; price: number };

export function WhatsappOrderForms({
  requestId,
  storePrice,
  variants,
  defaultVariantId,
  maxMarkupBp,
}: {
  requestId: string;
  storePrice: number;
  variants: Variant[];
  defaultVariantId: string | null;
  maxMarkupBp: number | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const keyRef = useRef<string | null>(null);
  const [variantId, setVariantId] = useState(defaultVariantId ?? "");
  const base = variants.find((v) => v.id === variantId)?.price ?? storePrice;

  const err = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    keyRef.current ??= crypto.randomUUID();
    const input = { requestId, idempotencyKey: keyRef.current, ...Object.fromEntries(fd.entries()) };
    setErrors({});
    start(async () => {
      const res = await createWhatsappOrderAction(input);
      if (res.ok) {
        setMsg({ ok: true, text: "اتعمل الطلب في EasyOrders واترَبط بالمسوّق." });
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        setMsg({ ok: false, text: res.message });
        // A rejected attempt can be retried with corrected data under a new key.
        keyRef.current = null;
      }
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} noValidate className="space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5">
        <h2 className="text-lg font-extrabold text-white">إنشاء الطلب في EasyOrders</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="fullName" label="اسم العميل" error={errors.fullName}><Input id="fullName" name="fullName" {...err("fullName")} /></Field>
          <Field id="phone" label="موبايل العميل" error={errors.phone}><Input id="phone" name="phone" dir="ltr" type="tel" {...err("phone")} /></Field>
          <Field id="phoneAlt" label="موبايل تاني (اختياري)" error={errors.phoneAlt}><Input id="phoneAlt" name="phoneAlt" dir="ltr" type="tel" /></Field>
          <Field id="governorate" label="المحافظة" error={errors.governorate}>
            <Select id="governorate" name="governorate" defaultValue="" {...err("governorate")}>
              <option value="" disabled>اختر المحافظة</option>
              {EGYPT_GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
            </Select>
          </Field>
        </div>
        <Field id="address" label="العنوان بالتفصيل" error={errors.address}>
          <textarea id="address" name="address" rows={2} className={`${fieldClass} h-auto py-3`} {...err("address")} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {variants.length > 0 ? (
            <Field id="variantId" label="النوع" error={errors.variantId}>
              <Select id="variantId" name="variantId" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                <option value="">اختر النوع</option>
                {variants.map((v) => <option key={v.id} value={v.id}>{v.label} — {formatEGPAmount(v.price)} ج.م</option>)}
              </Select>
            </Field>
          ) : (
            <input type="hidden" name="variantId" value="" />
          )}
          <Field id="qty" label="الكمية" error={errors.qty}><Input id="qty" name="qty" type="number" min={1} max={20} defaultValue={1} /></Field>
          <Field
            id="sellPrice"
            label="سعر البيع للقطعة (ج.م)"
            error={errors.sellPrice}
            hint={`سعر المتجر ${formatEGPAmount(base)} ج.م${maxMarkupBp !== null ? ` • أقصى زيادة ${maxMarkupBp / 100}%` : ""}`}
          >
            <Input id="sellPrice" name="sellPrice" inputMode="decimal" defaultValue={String(base / 100)} {...err("sellPrice")} />
          </Field>
        </div>
        <Field id="note" label="ملاحظات للشحن (اختياري)" error={errors.note}><Input id="note" name="note" /></Field>
        <Button type="submit" disabled={pending}>{pending ? "جاري الإنشاء…" : "إنشاء الطلب"}</Button>
      </form>

      <LinkAndCancel requestId={requestId} pending={pending} start={start} setMsg={setMsg} onDone={() => router.refresh()} />

      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
    </div>
  );
}

function LinkAndCancel({
  requestId,
  pending,
  start,
  setMsg,
  onDone,
}: {
  requestId: string;
  pending: boolean;
  start: (cb: () => Promise<void>) => void;
  setMsg: (m: { ok: boolean; text: string }) => void;
  onDone: () => void;
}) {
  const [eoOrderId, setEoOrderId] = useState("");
  const [reason, setReason] = useState("");
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="font-extrabold text-white">أو اربط طلب اتعمل في EasyOrders</h2>
        <p className="text-xs text-slate-400">اعمل الطلب من لوحة EasyOrders بسعر البيع، وحط الـ ID بتاعه هنا.</p>
        <label htmlFor="eo-order-id" className="sr-only">ID الطلب في EasyOrders</label>
        <Input id="eo-order-id" dir="ltr" value={eoOrderId} onChange={(e) => setEoOrderId(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
        <Button size="sm" variant="outline" disabled={pending || !eoOrderId} onClick={() => start(async () => {
          const res = await linkWhatsappOrderAction({ requestId, eoOrderId });
          setMsg(res.ok ? { ok: true, text: "اترَبط الطلب بالمسوّق." } : { ok: false, text: res.message });
          if (res.ok) onDone();
        })}>ربط الطلب</Button>
      </div>
      <div className="space-y-3 rounded-2xl border border-danger/20 bg-danger/5 p-5">
        <h2 className="font-extrabold text-white">إلغاء الطلب</h2>
        <label htmlFor="cancel-reason" className="sr-only">سبب الإلغاء</label>
        <Input id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="السبب (بيظهر للمسوّق)" />
        <Button size="sm" variant="danger" disabled={pending || reason.trim().length < 3} onClick={() => start(async () => {
          const res = await cancelWhatsappRequestAction({ requestId, reason });
          setMsg(res.ok ? { ok: true, text: "اتلغى الطلب." } : { ok: false, text: res.message });
          if (res.ok) onDone();
        })}>إلغاء</Button>
      </div>
    </div>
  );
}
