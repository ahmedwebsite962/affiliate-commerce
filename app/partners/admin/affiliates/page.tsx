import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AffiliateRowActions } from "@/components/admin/AffiliateRowActions";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { Input } from "@/components/ui/input";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { AFFILIATE_STATUS_LABEL } from "@/lib/domain/affiliate-status";
import type { AffiliateStatus, Prisma } from "@/lib/generated/prisma/client";
import { formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "المسوّقين" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });
const TABS: (AffiliateStatus | "all")[] = ["pending", "active", "suspended", "rejected", "all"];

async function AffiliatesTable({ searchParams }: { searchParams: PageProps<"/partners/admin/affiliates">["searchParams"] }) {
  const viewer = await requirePermission("affiliates_view");
  const canManage = hasPermission(viewer, "affiliates_manage");
  const sp = await searchParams;
  const status = TABS.includes(sp.status as AffiliateStatus) ? (sp.status as AffiliateStatus | "all") : "pending";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const linkRequestsOnly = sp.link === "requests";

  const onlyAffiliates: Prisma.AffiliateWhereInput = { user: { role: "affiliate" } };
  const where: Prisma.AffiliateWhereInput = {
    AND: [onlyAffiliates],
    ...(status === "all" || linkRequestsOnly ? {} : { status }),
    ...(linkRequestsOnly ? { linkRequests: { some: { status: "pending" } } } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q.toUpperCase() } },
            { phone: { contains: q } },
            { user: { fullName: { contains: q, mode: "insensitive" } } },
            { user: { email: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [counts, rows, linkRequestCount] = await Promise.all([
    db().affiliate.groupBy({ by: ["status"], where: onlyAffiliates, _count: { _all: true } }),
    db().affiliate.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, code: true, status: true, linkEnabled: true, phone: true, governorate: true, createdAt: true,
        user: { select: { fullName: true, email: true } },
        _count: { select: { orders: true, linkRequests: { where: { status: "pending" } } } },
      },
    }),
    db().linkRequest.count({ where: { status: "pending", affiliate: onlyAffiliates } }),
  ]);
  const count = (s: AffiliateStatus | "all") =>
    s === "all" ? counts.reduce((n, c) => n + c._count._all, 0) : (counts.find((c) => c.status === s)?._count._all ?? 0);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-1">
          {TABS.map((t) => (
            <li key={t}>
              <Link
                href={`/admin/affiliates?status=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                title={`عرض المسوّقين: ${t === "all" ? "الكل" : AFFILIATE_STATUS_LABEL[t]}`}
                aria-current={status === t && !linkRequestsOnly ? "true" : undefined}
                className={cn("block rounded-xl px-3.5 py-1.5 text-xs font-bold", status === t && !linkRequestsOnly ? "bg-gold text-ink" : "text-slate-300 hover:text-azure")}
              >
                {t === "all" ? "الكل" : AFFILIATE_STATUS_LABEL[t]} ({formatNumber(count(t))})
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/admin/affiliates?link=requests"
              title="المسوّقين اللي طالبين تفعيل لينك الإحالة"
              aria-current={linkRequestsOnly ? "true" : undefined}
              className={cn(
                "block rounded-xl px-3.5 py-1.5 text-xs font-bold",
                linkRequestsOnly ? "bg-gold text-ink" : linkRequestCount ? "text-gold hover:text-azure" : "text-slate-300 hover:text-azure",
              )}
            >
              طلبات تفعيل اللينك ({formatNumber(linkRequestCount)})
            </Link>
          </li>
        </ul>
        <form action="/admin/affiliates" className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="aff-q" className="sr-only">بحث</label>
          <Input id="aff-q" name="q" defaultValue={q} placeholder="اسم، إيميل، موبايل أو كود" className="h-10 w-64" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
        <table className="w-full min-w-[1080px] text-sm">
          <thead className="bg-surface-2 text-xs text-slate-400">
            <tr>
              {["المسوّق", "الكود", "الموبايل", "المحافظة", "الحالة", "اللينك", "الطلبات", "التسجيل", "إجراء"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((a) => (
              <tr key={a.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <Link href={`/admin/affiliates/${a.id}`} title={`ملف ${a.user.fullName}`} className="font-bold text-white hover:text-gold">{a.user.fullName}</Link>
                  <p className="text-xs text-slate-500" dir="ltr">{a.user.email}</p>
                </td>
                <td className="px-4 py-3 font-bold text-gold" dir="ltr">{a.code}</td>
                <td className="px-4 py-3 text-slate-300" dir="ltr">{a.phone}</td>
                <td className="px-4 py-3 text-slate-300">{a.governorate}</td>
                <td className="px-4 py-3 text-slate-200">{AFFILIATE_STATUS_LABEL[a.status]}</td>
                <td className="px-4 py-3">
                  {a.linkEnabled ? <span className="text-success">شغال</span> : <span className="text-slate-500">متوقف</span>}
                  {a._count.linkRequests ? (
                    <Link href={`/admin/affiliates/${a.id}#link-requests`} title="طلب تفعيل اللينك" className="ms-2 whitespace-nowrap rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-gold">
                      طالب تفعيل
                    </Link>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-slate-300">{formatNumber(a._count.orders)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-400">{dateFmt.format(a.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {canManage ? <AffiliateRowActions affiliateId={a.id} name={a.user.fullName} status={a.status} /> : null}
                    <Link href={`/admin/affiliates/${a.id}`} title={`ملف ${a.user.fullName}`} className="inline-flex h-8 items-center rounded-lg border border-white/10 px-3 text-xs font-bold text-slate-200 hover:border-azure hover:text-azure">
                      فتح الملف
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">مفيش مسوّقين هنا.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminAffiliatesPage({ searchParams }: PageProps<"/partners/admin/affiliates">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">المسوّقين</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <AffiliatesTable searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
