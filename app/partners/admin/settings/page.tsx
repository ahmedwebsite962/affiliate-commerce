import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { ShippingRatesEditor } from "@/components/admin/ShippingRatesEditor";
import { StatusMappingsEditor, type MappingRow } from "@/components/admin/StatusMappingsEditor";
import { db } from "@/lib/db/prisma";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireOwner } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "الإعدادات" };

async function Settings() {
  const user = await requireOwner();
  const s = await getSettings();
  const wa = s.ownerWhatsapp ? `0${s.ownerWhatsapp.replace(/^20/, "")}` : "";
  return (
    <SettingsForm
      canEdit={user.role === "owner"}
      initial={{
        affiliateLinksEnabled: s.affiliateLinksEnabled,
        affiliateWhatsappEnabled: s.affiliateWhatsappEnabled,
        affiliateDirectOrdersEnabled: s.affiliateDirectOrdersEnabled,
        refCookieDays: s.refCookieDays,
        ownerWhatsapp: wa,
        maxMarkupPercent: s.maxMarkupBp === null ? null : s.maxMarkupBp / 100,
        showHiddenProducts: s.showHiddenProducts,
        returnWindowDays: s.returnWindowDays,
        minPayoutEgp: s.minPayout / 100,
        fraudDeliveryRatePercent: s.fraudDeliveryRateBp / 100,
        fraudMinOrders: s.fraudMinOrders,
        supportPhone: s.supportPhone ?? "",
        supportEmail: s.supportEmail ?? "",
        instagramUrl: s.instagramUrl ?? "",
        facebookUrl: s.facebookUrl ?? "",
        tiktokUrl: s.tiktokUrl ?? "",
      }}
    />
  );
}

async function StatusesAndShipping() {
  await requireOwner();
  const [mappings, seen, rates] = await Promise.all([
    db().statusMapping.findMany({ orderBy: { eoStatus: "asc" }, select: { eoStatus: true, stage: true, label: true } }),
    db().order.findMany({ distinct: ["eoStatus"], select: { eoStatus: true } }),
    db().shippingRate.findMany({ orderBy: { governorate: "asc" }, select: { governorate: true, price: true, isActive: true } }),
  ]);
  const known = new Set(mappings.map((m) => m.eoStatus));
  const unmapped: MappingRow[] = seen
    .filter((o) => !known.has(o.eoStatus))
    .map((o) => ({ eoStatus: o.eoStatus, stage: "new", label: o.eoStatus, unmapped: true }));
  return (
    <>
      <section aria-labelledby="statuses-title" className="space-y-3">
        <h2 id="statuses-title" className="text-lg font-extrabold text-white">حالات الطلب</h2>
        <p className="text-xs text-slate-400">
          كل حالة في EasyOrders بتتربط بمرحلة عندنا. &quot;تسليم&quot; بيأكد العمولة، و&quot;ملغي / رفض / مرتجع&quot; بيلغيها.
          التغيير بيتطبق على أي تحديث جاي للطلبات.
        </p>
        <StatusMappingsEditor rows={[...unmapped, ...mappings]} />
      </section>
      <section aria-labelledby="shipping-title" className="space-y-3">
        <h2 id="shipping-title" className="text-lg font-extrabold text-white">أسعار الشحن</h2>
        <p className="text-xs text-slate-400">بتتحسب على العميل في صفحة الدفع. الشحن عمره ما بيتخصم من المسوّق.</p>
        <ShippingRatesEditor rows={rates} />
      </section>
    </>
  );
}

export default function AdminSettingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">الإعدادات</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Settings />
      </Suspense>
      <div className="mt-10 space-y-10">
        <Suspense fallback={<PanelSkeleton />}>
          <StatusesAndShipping />
        </Suspense>
      </div>
    </main>
  );
}
