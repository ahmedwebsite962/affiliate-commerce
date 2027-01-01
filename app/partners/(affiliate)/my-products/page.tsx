import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogGrid } from "@/components/partners/CatalogGrid";
import { LinkAccessPanel, LinkAccessProvider } from "@/components/partners/LinkAccess";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { getAffiliateCatalog } from "@/lib/affiliates/catalog";
import { getLinkAccess } from "@/lib/affiliates/link-requests";
import { getShippingOptions } from "@/lib/checkout/shipping";
import { requireActiveAffiliate } from "@/lib/auth/session";

export const metadata: Metadata = { title: "منتجاتي" };

async function MyProducts() {
  const { affiliate } = await requireActiveAffiliate();
  const [{ items, methods }, access, shipping] = await Promise.all([
    getAffiliateCatalog(affiliate.id, { mineOnly: true }),
    getLinkAccess(affiliate.id),
    getShippingOptions(),
  ]);
  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center text-sm text-slate-400">
        لسه مضفتش منتجات.{" "}
        <Link href="/catalog" title="الكتالوج" className="font-bold text-gold underline">
          افتح الكتالوج
        </Link>{" "}
        ودوس على النجمة عشان تضيف.
      </p>
    );
  }
  return (
    <LinkAccessProvider access={access}>
      <div className="mb-6"><LinkAccessPanel /></div>
      <CatalogGrid items={items} methods={methods} shipping={shipping} removeOnUnstar />
    </LinkAccessProvider>
  );
}

export default function MyProductsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">منتجاتي</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <MyProducts />
      </Suspense>
    </main>
  );
}
