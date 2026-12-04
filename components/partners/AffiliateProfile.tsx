import Image from "next/image";
import type { ReactNode } from "react";
import type { AffiliateProfileData } from "@/lib/affiliates/profile";
import { SOURCE_LABEL } from "@/lib/affiliates/profile";
import { BUCKET_LABEL, type OrderBucket } from "@/lib/domain/affiliate-stats";
import { formatEGPAmount, formatNumber, formatRateBp } from "@/lib/money";
import { storeUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

const BUCKET_TONE: Record<OrderBucket, string> = {
  pending: "text-warning",
  in_delivery: "text-azure",
  delivered: "text-success",
  cancelled_returned: "text-danger",
};

function Card({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className={cn("mt-2 text-2xl font-black text-white", tone)}>{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  );
}

const egp = (p: number) => `${formatEGPAmount(p)} ج.م`;

/** The affiliate profile page. Shared by the affiliate dashboard and the admin affiliate view. */
export function AffiliateProfile({ data, filter }: { data: AffiliateProfileData; filter: ReactNode }) {
  const { stats } = data;
  const total = stats.pendingEarnings + stats.deliveredEarnings;
  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white">{data.affiliate.fullName}</h1>
          <p className="mt-1 text-sm text-slate-400">
            كود المسوّق: <span dir="ltr" className="font-bold text-gold">{data.affiliate.code}</span> • {data.affiliate.governorate} • عضو من{" "}
            {dateFmt.format(data.affiliate.createdAt)}
          </p>
        </div>
        {filter}
      </div>

      <section aria-labelledby="orders-cards">
        <h2 id="orders-cards" className="mb-3 text-sm font-extrabold text-gold">الطلبات</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          <Card label="منتجات بشتغل عليها" value={formatNumber(data.products.length)} />
          <Card label="إجمالي الطلبات" value={formatNumber(stats.orders)} hint={`${formatNumber(stats.pieces)} قطعة`} />
          {(Object.keys(BUCKET_LABEL) as OrderBucket[]).map((b) => (
            <Card key={b} label={BUCKET_LABEL[b]} value={formatNumber(stats.buckets[b])} tone={BUCKET_TONE[b]} />
          ))}
          <Card label="نسبة التوصيل" value={stats.deliveryRateBp === null ? "—" : formatRateBp(stats.deliveryRateBp)} />
          <Card label="ضغطات اللينك" value={formatNumber(data.clicks)} />
        </div>
      </section>

      <section aria-labelledby="money-cards">
        <h2 id="money-cards" className="mb-3 text-sm font-extrabold text-gold">الأرباح</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card label="لسه متأكدتش" value={egp(stats.pendingEarnings)} hint="طلبات لسه متوصلتش" tone="text-warning" />
          <Card label="أرباح طلبات اتوصلت" value={egp(stats.deliveredEarnings)} hint="عمولة + زيادة سعر" tone="text-success" />
          <Card label="إجمالي الأرباح" value={egp(total)} hint="من غير الملغي والمرتجع" tone="text-gold" />
        </div>
      </section>

      <section aria-labelledby="products-table">
        <h2 id="products-table" className="mb-3 text-sm font-extrabold text-gold">المنتجات اللي بشتغل عليها</h2>
        {data.products.length === 0 ? (
          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-center text-sm text-slate-400">
            لسه مفيش منتجات. ضيف منتجات من الكتالوج وابدأ تسوّق.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-surface-2 text-xs text-slate-400">
                <tr>
                  {["المنتج", "ضغطات", "طلبات", "قطع", "اتوصل", "الأرباح"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <a href={storeUrl(`/p/${p.slug}`)} title={p.name} target="_blank" rel="noopener" className="flex items-center gap-3 hover:text-azure">
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                          {p.image ? <Image src={p.image} alt={p.name} title={p.name} fill sizes="40px" className="object-cover" /> : null}
                        </span>
                        <span className="line-clamp-1 max-w-xs text-slate-200">{p.name}</span>
                      </a>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{formatNumber(p.clicks)}</td>
                    <td className="px-4 py-3 text-slate-300">{formatNumber(p.orders)}</td>
                    <td className="px-4 py-3 text-slate-300">{formatNumber(p.pieces)}</td>
                    <td className="px-4 py-3 text-success">{formatNumber(p.deliveredPieces)}</td>
                    <td className="px-4 py-3 font-bold text-gold">{egp(p.earnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="orders-table">
        <h2 id="orders-table" className="mb-3 text-sm font-extrabold text-gold">الطلبات</h2>
        {data.orders.length === 0 ? (
          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-center text-sm text-slate-400">مفيش طلبات في الفترة دي.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
            <table className="w-full min-w-[960px] text-sm">
              <thead className="bg-surface-2 text-xs text-slate-400">
                <tr>
                  {["الطلب", "التاريخ", "المصدر", "المنتجات", "سعر البيع", "العميل", "المحافظة", "الحالة", "العمولة", "زيادة السعر"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {data.orders.map((o) => {
                  const lost = o.bucket === "cancelled_returned";
                  return (
                    <tr key={o.id}>
                      <td className="px-3 py-3 font-bold text-white" dir="ltr">{o.number}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-400">{dateFmt.format(o.createdAt)}</td>
                      <td className="px-3 py-3 text-slate-300">{SOURCE_LABEL[o.source]}</td>
                      <td className="max-w-xs px-3 py-3 text-slate-200"><span className="line-clamp-2">{o.products}</span></td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-200">{egp(o.sellTotal)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-300">{o.customer}</td>
                      <td className="px-3 py-3 text-slate-300">{o.governorate}</td>
                      <td className={cn("whitespace-nowrap px-3 py-3 font-semibold", BUCKET_TONE[o.bucket])}>{o.stageLabel}</td>
                      <td className={cn("whitespace-nowrap px-3 py-3 font-bold", lost ? "text-slate-500 line-through" : "text-gold")}>{egp(o.commission)}</td>
                      <td className={cn("whitespace-nowrap px-3 py-3", lost ? "text-slate-500 line-through" : "text-slate-200")}>{o.markup ? egp(o.markup) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
