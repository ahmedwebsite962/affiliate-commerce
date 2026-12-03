"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateSettingsAction } from "@/lib/admin/actions/settings";

type Values = {
  affiliateLinksEnabled: boolean;
  refCookieDays: number;
  ownerWhatsapp: string;
  maxMarkupPercent: number | null;
  showHiddenProducts: boolean;
};

export function SettingsForm({ initial, canEdit }: { initial: Values; canEdit: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const markup = String(fd.get("maxMarkupPercent") ?? "").trim();
    start(async () => {
      const res = await updateSettingsAction({
        affiliateLinksEnabled: fd.get("affiliateLinksEnabled") === "on",
        refCookieDays: Number(fd.get("refCookieDays")),
        ownerWhatsapp: String(fd.get("ownerWhatsapp") ?? ""),
        maxMarkupPercent: markup === "" ? null : Number(markup),
        showHiddenProducts: fd.get("showHiddenProducts") === "on",
      });
      setMsg(res.ok ? { ok: true, text: res.message ?? "تم." } : { ok: false, text: res.message });
    });
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5">
      <fieldset disabled={!canEdit || pending} className="space-y-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">المسوّقين والروابط</legend>
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" name="affiliateLinksEnabled" defaultChecked={initial.affiliateLinksEnabled} className="h-4 w-4" />
          روابط الإحالة شغالة (لو اتقفلت: زرار &quot;انسخ الرابط&quot; يختفي واللينكات القديمة تفتح المنتج من غير ما تتحسب)
        </label>
        <Field id="refCookieDays" label="مدة كوكي الإحالة (أيام)">
          <Input id="refCookieDays" name="refCookieDays" type="number" min={1} max={90} defaultValue={initial.refCookieDays} className="w-32" />
        </Field>
        <Field id="ownerWhatsapp" label="رقم واتساب الإدارة (طلبات واتساب بتروحله)" hint="مثال: 01012345678">
          <Input id="ownerWhatsapp" name="ownerWhatsapp" dir="ltr" defaultValue={initial.ownerWhatsapp} className="w-60" />
        </Field>
        <Field id="maxMarkupPercent" label="أقصى زيادة على سعر المتجر في طلبات واتساب (%)" hint="سيبه فاضي = من غير حد أقصى">
          <Input id="maxMarkupPercent" name="maxMarkupPercent" inputMode="decimal" defaultValue={initial.maxMarkupPercent ?? ""} className="w-32" />
        </Field>
      </fieldset>
      <fieldset disabled={!canEdit || pending} className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">المتجر</legend>
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" name="showHiddenProducts" defaultChecked={initial.showHiddenProducts} className="h-4 w-4" />
          اعرض المنتجات المخفية في EasyOrders
        </label>
      </fieldset>
      {canEdit ? <Button type="submit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ الإعدادات"}</Button> : <p className="text-xs text-slate-400">التعديل متاح للمالك فقط.</p>}
      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
    </form>
  );
}
