import "server-only";
import { db } from "@/lib/db/prisma";
import { bucketForStage, summarizeAffiliateOrders, type AffiliateStats, type OrderBucket } from "@/lib/domain/affiliate-stats";
import { STAGE_LABEL, maskPhone } from "@/lib/domain/orders";
import type { DateRange } from "@/lib/domain/period";
import type { OrderSource } from "@/lib/generated/prisma/enums";

export const SOURCE_LABEL: Record<OrderSource, string> = {
  direct: "مباشر",
  link: "لينك",
  whatsapp: "واتساب",
  manual_link: "ربط يدوي",
};

export type ProfileOrderRow = {
  id: string;
  number: string;
  createdAt: Date;
  source: OrderSource;
  products: string;
  pieces: number;
  /** What the customer pays for the products (affiliate price for WhatsApp orders). */
  sellTotal: number;
  governorate: string;
  customer: string;
  stageLabel: string;
  bucket: OrderBucket;
  commission: number;
  markup: number;
};

export type ProfileProductRow = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  clicks: number;
  orders: number;
  pieces: number;
  deliveredPieces: number;
  earnings: number;
};

export type AffiliateProfileData = {
  affiliate: {
    id: string;
    code: string;
    status: string;
    linkEnabled: boolean;
    fullName: string;
    email: string;
    phone: string;
    governorate: string;
    createdAt: Date;
  };
  stats: Omit<AffiliateStats, "byProduct">;
  clicks: number;
  products: ProfileProductRow[];
  orders: ProfileOrderRow[];
};

const MAX_ORDERS_FOR_STATS = 5000;

/**
 * The affiliate profile page data. `affiliateId` MUST come from the session (affiliate) or from a
 * staff-only admin route — never from user input on affiliate pages.
 */
export async function getAffiliateProfile(affiliateId: string, range: DateRange): Promise<AffiliateProfileData | null> {
  const createdAt = range.gte || range.lt ? { gte: range.gte, lt: range.lt } : undefined;
  const [affiliate, orders, clicksByProduct, myProducts] = await Promise.all([
    db().affiliate.findUnique({
      where: { id: affiliateId },
      select: {
        id: true, code: true, status: true, linkEnabled: true, phone: true, governorate: true, createdAt: true,
        user: { select: { fullName: true, email: true } },
      },
    }),
    db().order.findMany({
      where: { affiliateId, createdAt },
      orderBy: { createdAt: "desc" },
      take: MAX_ORDERS_FOR_STATS,
      select: {
        id: true, eoOrderNumber: true, createdAt: true, source: true, stage: true, governorate: true,
        customerName: true, customerPhone: true,
        items: { select: { productId: true, productName: true, qty: true, affiliateUnitPrice: true, commissionAmount: true, markupAmount: true } },
      },
    }),
    db().click.groupBy({ by: ["productId"], where: { affiliateId, createdAt }, _count: { _all: true } }),
    db().affiliateProduct.findMany({ where: { affiliateId }, select: { productId: true } }),
  ]);
  if (!affiliate) return null;

  const { byProduct, ...stats } = summarizeAffiliateOrders(orders);
  const clickMap = new Map(clicksByProduct.map((c) => [c.productId, c._count._all]));
  const totalClicks = clicksByProduct.reduce((s, c) => s + c._count._all, 0);

  const productIds = new Set<string>([
    ...myProducts.map((p) => p.productId),
    ...byProduct.keys(),
    ...clicksByProduct.flatMap((c) => (c.productId ? [c.productId] : [])),
  ]);
  const productRows = productIds.size
    ? await db().product.findMany({
        where: { id: { in: [...productIds] } },
        select: { id: true, name: true, slug: true, thumb: true, images: true },
      })
    : [];

  const products: ProfileProductRow[] = productRows
    .map((p) => {
      const s = byProduct.get(p.id);
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        image: p.images[0] ?? p.thumb,
        clicks: clickMap.get(p.id) ?? 0,
        orders: s?.orders ?? 0,
        pieces: s?.pieces ?? 0,
        deliveredPieces: s?.deliveredPieces ?? 0,
        earnings: s?.earnings ?? 0,
      };
    })
    .sort((a, b) => b.earnings - a.earnings || b.orders - a.orders || b.clicks - a.clicks);

  const orderRows: ProfileOrderRow[] = orders.slice(0, 100).map((o) => {
    const first = o.customerName.trim().split(/\s+/)[0] ?? "";
    return {
      id: o.id,
      number: o.eoOrderNumber ?? o.id.slice(0, 8),
      createdAt: o.createdAt,
      source: o.source,
      products: o.items.map((i) => (i.qty > 1 ? `${i.productName} × ${i.qty}` : i.productName)).join("، "),
      pieces: o.items.reduce((s, i) => s + i.qty, 0),
      sellTotal: o.items.reduce((s, i) => s + i.affiliateUnitPrice * i.qty, 0),
      governorate: o.governorate,
      // Privacy: first name + last 3 phone digits only.
      customer: `${first} (${maskPhone(o.customerPhone).slice(-3)})`,
      stageLabel: STAGE_LABEL[o.stage],
      bucket: bucketForStage(o.stage),
      commission: o.items.reduce((s, i) => s + i.commissionAmount, 0),
      markup: o.items.reduce((s, i) => s + i.markupAmount, 0),
    };
  });

  return {
    affiliate: {
      id: affiliate.id,
      code: affiliate.code,
      status: affiliate.status,
      linkEnabled: affiliate.linkEnabled,
      fullName: affiliate.user.fullName,
      email: affiliate.user.email,
      phone: affiliate.phone,
      governorate: affiliate.governorate,
      createdAt: affiliate.createdAt,
    },
    stats,
    clicks: totalClicks,
    products,
    orders: orderRows,
  };
}
