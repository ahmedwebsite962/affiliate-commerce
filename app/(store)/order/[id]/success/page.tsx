import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { CheckCircle2, PackageSearch } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db/prisma";
import { maskPhone } from "@/lib/domain/orders";
import { formatEGPAmount, formatNumber } from "@/lib/money";

/** Placeholder so the layout shell prerenders; real ids render on demand inside <Suspense>. */
export function generateStaticParams(): { id: string }[] {
  return [{ id: "_" }];
}

export const metadata: Metadata = {
  title: "تم استلام طلبك",
  robots: { index: false, follow: false },
};

async function OrderSummary({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const order = await db().order.findUnique({
    where: { id },
    select: {
      eoOrderNumber: true, customerName: true, customerPhone: true, governorate: true,
      subtotal: true, shippingCost: true, total: true,
      items: { select: { id: true, productName: true, variantLabel: true, qty: true, affiliateUnitPrice: true } },
    },
  });
  if (!order) notFound();
  const number = order.eoOrderNumber ?? id.slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-success/30 bg-success/10 p-6 text-center">
        <CheckCircle2 aria-hidden="true" className="mx-auto h-14 w-14 text-success" />
        <h1 className="mt-3 text-2xl font-extrabold text-white">شكرًا يا {order.customerName.split(" ")[0]}، طلبك وصلنا</h1>
        <p className="mt-2 text-sm text-slate-300">
          رقم الطلب: <span dir="ltr" className="font-black text-gold">{number}</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          هنكلمك على الرقم المنتهي بـ <span dir="ltr">{maskPhone(order.customerPhone).slice(-3)}</span> لتأكيد الطلب قبل الشحن.
        </p>
      </div>

      <section aria-labelledby="order-items" className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 id="order-items" className="mb-3 text-lg font-extrabold text-white">تفاصيل الطلب</h2>
        <ul className="divide-y divide-white/5">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-2 text-sm">
              <span className="text-slate-200">
                {i.productName}
                {i.variantLabel ? ` — ${i.variantLabel}` : ""} × {formatNumber(i.qty)}
              </span>
              <span className="font-bold text-white">{formatEGPAmount(i.affiliateUnitPrice * i.qty)} ج.م</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
          <div className="flex justify-between text-slate-300">
            <dt>الشحن ({order.governorate})</dt>
            <dd>{formatEGPAmount(order.shippingCost)} ج.م</dd>
          </div>
          <div className="flex justify-between text-base">
            <dt className="font-extrabold text-white">الإجمالي (الدفع عند الاستلام)</dt>
            <dd className="font-black text-gold">{formatEGPAmount(order.total)} ج.م</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/track" title="تتبّع طلبك" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <PackageSearch aria-hidden="true" className="h-4 w-4" /> تتبّع الطلب
        </Link>
        <Link href="/" title="الرجوع للمتجر" className={buttonVariants({ size: "lg" })}>
          كمّل تسوّق
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage({ params }: PageProps<"/order/[id]/success">) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/[0.03]" />}>
        <OrderSummary params={params} />
      </Suspense>
    </main>
  );
}
