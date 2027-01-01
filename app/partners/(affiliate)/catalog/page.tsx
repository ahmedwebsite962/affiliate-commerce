import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { CatalogGrid } from "@/components/partners/CatalogGrid";
import { LinkAccessPanel, LinkAccessProvider } from "@/components/partners/LinkAccess";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { Input } from "@/components/ui/input";
import { getAffiliateCatalog } from "@/lib/affiliates/catalog";
import { getLinkAccess } from "@/lib/affiliates/link-requests";
import { getShippingOptions } from "@/lib/checkout/shipping";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "الكتالوج" };

async function Catalog({ searchParams }: { searchParams: PageProps<"/partners/catalog">["searchParams"] }) {
  const { affiliate } = await requireActiveAffiliate();
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.slice(0, 80) : "";
  const [{ items, methods }, access, shipping] = await Promise.all([
    getAffiliateCatalog(affiliate.id, { query: q }),
    getLinkAccess(affiliate.id),
    getShippingOptions(),
  ]);
  return (
    <LinkAccessProvider access={access}>
      <div className="mb-6"><LinkAccessPanel /></div>
      <form action="/catalog" role="search" className="mb-6 flex max-w-xl gap-2">
        <label htmlFor="catalog-q" className="sr-only">ابحث في الكتالوج</label>
        <Input id="catalog-q" name="q" type="search" defaultValue={q} placeholder="ابحث باسم المنتج أو SKU" />
        <button type="submit" aria-label="بحث" className="gold-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-ink">
          <Search className="h-5 w-5" />
        </button>
      </form>
      <p className="mb-4 text-xs text-slate-400">
        {formatNumber(items.length)} منتج متاح للتسويق
      </p>
      <CatalogGrid items={items} methods={methods} shipping={shipping} />
    </LinkAccessProvider>
  );
}

export default function CatalogPage({ searchParams }: PageProps<"/partners/catalog">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">الكتالوج</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">اختار المنتج: أضف طلب لعميلك مباشرة، أو اطلب عبر واتساب، أو انسخ لينكك وانشره.</p>
      <Suspense fallback={<PanelSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
