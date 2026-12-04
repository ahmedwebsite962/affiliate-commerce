import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { WhatsappOrderForms } from "@/components/admin/WhatsappOrderForms";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { STAGE_LABEL } from "@/lib/domain/orders";
import { WA_STATUS_LABEL } from "@/lib/domain/whatsapp-status";
import { whatsappRef } from "@/lib/domain/whatsapp";
import { applyRateBp, formatEGPAmount, formatRateBp } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "طلب واتساب" };

export function generateStaticParams(): { id: string }[] {
  return [{ id: "_" }];
}

async function RequestDetail({ params }: { params: PageProps<"/partners/admin/whatsapp/[id]">["params"] }) {
  await requirePermission("whatsapp_manage");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [r, settings] = await Promise.all([
    db().whatsappRequest.findUnique({
      where: { id },
      select: {
        id: true, number: true, status: true, cancelReason: true, createdAt: true, variantId: true,
        affiliate: { select: { id: true, code: true, phone: true, user: { select: { fullName: true } } } },
        product: {
          select: {
            name: true, sku: true, price: true, salePrice: true, commissionRateBp: true,
            variants: { where: { isActive: true }, select: { id: true, label: true, price: true, salePrice: true } },
          },
        },
        order: { select: { id: true, eoOrderNumber: true, stage: true } },
      },
    }),
    getSettings(),
  ]);
  if (!r) notFound();
  const storePrice = r.product.salePrice ?? r.product.price;

  return (
    <div className="space-y-6">
      <Link href="/admin/whatsapp" title="كل طلبات واتساب" className="text-xs text-slate-400 hover:text-azure">← كل طلبات واتساب</Link>
      <header className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h1 className="text-2xl font-extrabold text-white">
          طلب <span dir="ltr" className="text-gold">{whatsappRef(r.number)}</span> — {WA_STATUS_LABEL[r.status]}
        </h1>
        <dl className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-300 sm:grid-cols-2">
          <div>المسوّق: <Link href={`/admin/affiliates/${r.affiliate.id}`} title={`ملف ${r.affiliate.user.fullName}`} className="font-bold text-white hover:text-gold">{r.affiliate.user.fullName}</Link> (<span dir="ltr">{r.affiliate.code}</span> • <span dir="ltr">{r.affiliate.phone}</span>)</div>
          <div>المنتج: <span className="font-bold text-white">{r.product.name}</span>{r.product.sku ? <span dir="ltr" className="text-xs text-slate-500"> ({r.product.sku})</span> : null}</div>
          <div>سعر المتجر: {formatEGPAmount(storePrice)} ج.م</div>
          <div>العمولة: {r.product.commissionRateBp !== null ? `${formatRateBp(r.product.commissionRateBp)} (${formatEGPAmount(applyRateBp(storePrice, r.product.commissionRateBp))} ج.م/قطعة)` : "غير محددة"}</div>
        </dl>
        {r.order ? (
          <p className="mt-3 text-sm text-success">
            اتعمل الطلب <span dir="ltr">{r.order.eoOrderNumber ?? r.order.id.slice(0, 8)}</span> • {STAGE_LABEL[r.order.stage]}
          </p>
        ) : null}
        {r.cancelReason ? <p className="mt-3 text-sm text-danger">سبب الإلغاء: {r.cancelReason}</p> : null}
      </header>
      {r.status === "awaiting_details" ? (
        <WhatsappOrderForms
          requestId={r.id}
          storePrice={storePrice}
          variants={r.product.variants.map((v) => ({ id: v.id, label: v.label, price: v.salePrice ?? v.price }))}
          defaultVariantId={r.variantId}
          maxMarkupBp={settings.maxMarkupBp}
        />
      ) : null}
    </div>
  );
}

export default function AdminWhatsappRequestPage({ params }: PageProps<"/partners/admin/whatsapp/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<PanelSkeleton />}>
        <RequestDetail params={params} />
      </Suspense>
    </main>
  );
}
