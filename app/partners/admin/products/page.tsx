import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { ProductRatesTable } from "@/components/admin/ProductRatesTable";
import { SyncNowButton } from "@/components/admin/SyncNowButton";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import type { SyncStats } from "@/lib/catalog/sync";
import { formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "المنتجات والعمولات" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });

async function AdminProductsContent() {
  const user = await requirePermission("products_view");
  const [lastRun, counts, products] = await Promise.all([
    db().syncRun.findFirst({ where: { kind: "products" }, orderBy: { startedAt: "desc" } }),
    db().product.groupBy({ by: ["isActive"], _count: true }),
    db().product.findMany({
      orderBy: [{ isActive: "desc" }, { position: "asc" }],
      take: 300,
      select: {
        id: true, name: true, slug: true, thumb: true, price: true, salePrice: true,
        isActive: true, eoHidden: true, commissionRateBp: true, affiliateEnabled: true,
      },
    }),
  ]);
  const active = counts.find((c) => c.isActive)?._count ?? 0;
  const inactive = counts.find((c) => !c.isActive)?._count ?? 0;
  const stats = (lastRun?.stats ?? null) as SyncStats | null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-extrabold text-white">المنتجات والعمولات</h1>
          <p className="mt-1 text-sm text-slate-400">
            {formatNumber(active)} منتج ظاهر • {formatNumber(inactive)} مخفي في EasyOrders
          </p>
          {lastRun ? (
            <p className="mt-1 text-xs text-slate-500">
              آخر مزامنة: {dateFmt.format(lastRun.startedAt)} —{" "}
              {lastRun.status === "succeeded" ? "نجحت" : lastRun.status === "running" ? "شغالة" : "فشلت"}
              {stats?.detailsPending ? ` • ${formatNumber(stats.detailsPending)} منتج تفاصيله لسه متسحبتش` : ""}
            </p>
          ) : (
            <p className="mt-1 text-xs text-warning">لم تتم أي مزامنة بعد.</p>
          )}
        </div>
        {hasPermission(user, "products_sync") ? <SyncNowButton /> : null}
      </header>

      {user.role !== "owner" ? (
        <p className="text-xs text-slate-400">تعديل العمولات متاح للمالك فقط.</p>
      ) : null}
      <ProductRatesTable rows={products} canEdit={user.role === "owner"} />
    </main>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AdminProductsContent />
    </Suspense>
  );
}
