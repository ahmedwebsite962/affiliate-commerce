"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { linkExistingOrderAction } from "@/lib/admin/actions/orders";

export function LinkExistingOrderForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    start(async () => {
      const res = await linkExistingOrderAction(Object.fromEntries(fd.entries()));
      setMsg(res.ok ? { ok: true, text: "اترَبط الطلب بالمسوّق." } : { ok: false, text: res.message });
      if (res.ok) {
        form.reset();
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-gold/25 bg-surface-2 p-5">
      <h2 className="text-lg font-extrabold text-white">ربط طلب موجود</h2>
      <p className="text-xs text-slate-400">
        حط الـ ID بتاع الطلب من EasyOrders. لو سبت كود المسوّق فاضي، هنستخدم كود الإحالة اللي EasyOrders سجّله من اللينك (?ref=).
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Field id="eoOrderId" label="ID الطلب في EasyOrders"><Input id="eoOrderId" name="eoOrderId" dir="ltr" required /></Field>
        <Field id="affiliateCode" label="كود المسوّق (اختياري)"><Input id="affiliateCode" name="affiliateCode" dir="ltr" /></Field>
        <Field id="reason" label="السبب / ملاحظة"><Input id="reason" name="reason" /></Field>
      </div>
      <Button type="submit" size="sm" disabled={pending}>{pending ? "جاري الربط…" : "ربط"}</Button>
      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
    </form>
  );
}
