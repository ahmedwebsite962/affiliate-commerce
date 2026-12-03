import type { Metadata } from "next";
import Image from "next/image";
import { SyncNowButton } from "@/components/admin/SyncNowButton";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import type { SyncStats } from "@/lib/catalog/sync";
import { formatEGPAmount, formatNumber, formatRateBp } from "@/lib/money";

export const metadata: Metadata = { title: "المنتجات والعمولات" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });

// Phase 4 adds rate editing, bulk actions and the affiliate toggle here.
export default async function AdminProductsPage() {
  await requireStaff();
  const [lastRun, counts, products] = await Promise.all([
    db().syncRun.findFirst({ where: { kind: "products" }, orderBy: { startedAt: "desc" } }),
    db().product.groupBy({ by: ["isActive"], _count: true }),
    db().product.findMany({
      orderBy: [{ isActive: "desc" }, { position: "asc" }],
      take: 300,
      select: {
        id: true, name: true, slug: true, thumb: true, price: true, salePrice: true,
        isActive: true, commissionRateBp: true, affiliateEnabled: true,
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
        <SyncNowButton />
      </header>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">قائمة المنتجات</caption>
          <thead className="bg-surface-2 text-xs text-slate-400">
            <tr>
              <th scope="col" className="px-4 py-3 text-start font-semibold">المنتج</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">السعر</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">الحالة</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">العمولة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {products.map((p) => (
              <tr key={p.id} className={p.isActive ? "" : "opacity-50"}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {p.thumb ? <Image src={p.thumb} alt={p.name} fill sizes="40px" className="object-cover" /> : null}
                    </span>
                    <span className="line-clamp-1 max-w-md text-slate-200">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-200">
                  {formatEGPAmount(p.salePrice ?? p.price)} ج.م
                  {p.salePrice !== null ? (
                    <span className="ms-2 text-xs text-slate-500 line-through">{formatEGPAmount(p.price)}</span>
                  ) : null}
                </td>
                <td className="px-4 py-3">{p.isActive ? <span className="text-success">ظاهر</span> : <span className="text-slate-500">مخفي</span>}</td>
                <td className="px-4 py-3 text-slate-300">
                  {p.commissionRateBp !== null ? formatRateBp(p.commissionRateBp) : <span className="text-slate-500">غير محددة</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
