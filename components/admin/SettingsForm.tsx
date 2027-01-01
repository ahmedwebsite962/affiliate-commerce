"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateSettingsAction } from "@/lib/admin/actions/settings";

type Values = {
  affiliateLinksEnabled: boolean;
  affiliateWhatsappEnabled: boolean;
  affiliateDirectOrdersEnabled: boolean;
  refCookieDays: number;
  ownerWhatsapp: string;
  maxMarkupPercent: number | null;
  showHiddenProducts: boolean;
  returnWindowDays: number;
  minPayoutEgp: number;
  fraudDeliveryRatePercent: number;
  fraudMinOrders: number;
  supportPhone: string;
  supportEmail: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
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
        affiliateWhatsappEnabled: fd.get("affiliateWhatsappEnabled") === "on",
        affiliateDirectOrdersEnabled: fd.get("affiliateDirectOrdersEnabled") === "on",
        refCookieDays: Number(fd.get("refCookieDays")),
        ownerWhatsapp: String(fd.get("ownerWhatsapp") ?? ""),
        maxMarkupPercent: markup === "" ? null : Number(markup),
        showHiddenProducts: fd.get("showHiddenProducts") === "on",
        returnWindowDays: Number(fd.get("returnWindowDays")),
        minPayoutEgp: Number(fd.get("minPayoutEgp")),
        fraudDeliveryRatePercent: Number(fd.get("fraudDeliveryRatePercent")),
        fraudMinOrders: Number(fd.get("fraudMinOrders")),
        supportPhone: String(fd.get("supportPhone") ?? ""),
        supportEmail: String(fd.get("supportEmail") ?? "").trim(),
        instagramUrl: String(fd.get("instagramUrl") ?? "").trim(),
        facebookUrl: String(fd.get("facebookUrl") ?? "").trim(),
        tiktokUrl: String(fd.get("tiktokUrl") ?? "").trim(),
      });
      setMsg(res.ok ? { ok: true, text: res.message ?? "تم." } : { ok: false, text: res.message });
    });
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5">
      <fieldset disabled={!canEdit || pending} className="space-y-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">المسوّقين وطرق البيع</legend>
        <p className="text-xs text-slate-400">افتح أو اقفل أي طريقة بيع للمسوّقين كلهم. الطريقة المقفولة زرارها بيختفي من الكتالوج.</p>
        <label className="flex items-start gap-3 text-sm text-slate-200">
          <input type="checkbox" name="affiliateDirectOrdersEnabled" defaultChecked={initial.affiliateDirectOrdersEnabled} className="mt-0.5 h-4 w-4" />
          <span>
            <b>إضافة طلب لعميل</b>: المسوّق يكتب بيانات العميل ويأكد، والطلب يتبعت لـ EasyOrders والشحن على طول
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-slate-200">
          <input type="checkbox" name="affiliateWhatsappEnabled" defaultChecked={initial.affiliateWhatsappEnabled} className="mt-0.5 h-4 w-4" />
          <span>
            <b>طلبات واتساب</b>: المسوّق يبعت بيانات العميل على واتساب الإدارة، والإدارة تعمل الطلب
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-slate-200">
          <input type="checkbox" name="affiliateLinksEnabled" defaultChecked={initial.affiliateLinksEnabled} className="mt-0.5 h-4 w-4" />
          <span>
            <b>روابط الإحالة</b>: لو اتقفلت، زرار &quot;انسخ الرابط&quot; يختفي واللينكات القديمة تفتح المنتج من غير ما تتحسب
          </span>
        </label>
        <Field id="refCookieDays" label="مدة كوكي الإحالة (أيام)">
          <Input id="refCookieDays" name="refCookieDays" type="number" min={1} max={90} defaultValue={initial.refCookieDays} className="w-32" />
        </Field>
        <Field id="ownerWhatsapp" label="رقم واتساب الإدارة (طلبات واتساب بتروحله)" hint="مثال: 01012345678">
          <Input id="ownerWhatsapp" name="ownerWhatsapp" dir="ltr" defaultValue={initial.ownerWhatsapp} className="w-60" />
        </Field>
        <Field id="maxMarkupPercent" label="أقصى زيادة على سعر المتجر في طلبات واتساب وطلبات المسوّقين (%)" hint="سيبه فاضي = من غير حد أقصى">
          <Input id="maxMarkupPercent" name="maxMarkupPercent" inputMode="decimal" defaultValue={initial.maxMarkupPercent ?? ""} className="w-32" />
        </Field>
      </fieldset>
      <fieldset disabled={!canEdit || pending} className="space-y-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">الفلوس والسحب</legend>
        <Field id="returnWindowDays" label="العمولة تبقى متاحة للسحب بعد التسليم بـ (أيام)" hint="0 = أول ما الطلب يتسلّم">
          <Input id="returnWindowDays" name="returnWindowDays" type="number" min={0} max={90} defaultValue={initial.returnWindowDays} className="w-32" />
        </Field>
        <Field id="minPayoutEgp" label="الحد الأدنى للسحب (جنيه)">
          <Input id="minPayoutEgp" name="minPayoutEgp" type="number" min={0} step="1" defaultValue={initial.minPayoutEgp} className="w-40" />
        </Field>
        <Field id="fraudDeliveryRatePercent" label="نسبة التسليم اللي تحتها المسوّق يبقى تحت المراقبة (%)">
          <Input id="fraudDeliveryRatePercent" name="fraudDeliveryRatePercent" type="number" min={0} max={100} defaultValue={initial.fraudDeliveryRatePercent} className="w-32" />
        </Field>
        <Field id="fraudMinOrders" label="بعد كام طلب منتهي نبدأ نحسب نسبة التسليم">
          <Input id="fraudMinOrders" name="fraudMinOrders" type="number" min={0} defaultValue={initial.fraudMinOrders} className="w-32" />
        </Field>
      </fieldset>
      <fieldset disabled={!canEdit || pending} className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">المتجر</legend>
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input type="checkbox" name="showHiddenProducts" defaultChecked={initial.showHiddenProducts} className="h-4 w-4" />
          اعرض المنتجات المخفية في EasyOrders
        </label>
      </fieldset>
      <fieldset disabled={!canEdit || pending} className="space-y-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <legend className="px-2 text-sm font-extrabold text-gold">بيانات التواصل في المتجر</legend>
        <p className="text-xs text-slate-400">بتظهر في فوتر المتجر. أي خانة فاضية مش هتظهر. زرار واتساب بيستخدم رقم واتساب الإدارة اللي فوق.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="supportPhone" label="رقم خدمة العملاء" hint="مثال: 01012345678">
            <Input id="supportPhone" name="supportPhone" dir="ltr" inputMode="tel" defaultValue={initial.supportPhone} />
          </Field>
          <Field id="supportEmail" label="إيميل خدمة العملاء">
            <Input id="supportEmail" name="supportEmail" type="email" dir="ltr" defaultValue={initial.supportEmail} />
          </Field>
          <Field id="instagramUrl" label="رابط إنستجرام">
            <Input id="instagramUrl" name="instagramUrl" dir="ltr" placeholder="https://instagram.com/..." defaultValue={initial.instagramUrl} />
          </Field>
          <Field id="facebookUrl" label="رابط فيسبوك">
            <Input id="facebookUrl" name="facebookUrl" dir="ltr" placeholder="https://facebook.com/..." defaultValue={initial.facebookUrl} />
          </Field>
          <Field id="tiktokUrl" label="رابط تيك توك">
            <Input id="tiktokUrl" name="tiktokUrl" dir="ltr" placeholder="https://tiktok.com/@..." defaultValue={initial.tiktokUrl} />
          </Field>
        </div>
      </fieldset>
      {canEdit ? <Button type="submit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ الإعدادات"}</Button> : <p className="text-xs text-slate-400">التعديل متاح للمالك فقط.</p>}
      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
    </form>
  );
}
