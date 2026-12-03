import "server-only";
import { visibleProductWhere } from "@/lib/catalog/queries";
import { db } from "@/lib/db/prisma";
import { linksActive } from "@/lib/domain/attribution";
import { matchesQuery, normalizeArabic } from "@/lib/domain/search";
import { plainExcerpt } from "@/lib/catalog/html";
import { applyRateBp } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { storeUrl } from "@/lib/site";

export type CatalogItem = {
  id: string;
  slug: string;
  name: string;
  sku: string | null;
  image: string | null;
  images: string[];
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  rateBp: number;
  commissionPerPiece: number;
  inStock: boolean;
  hasVariants: boolean;
  isMine: boolean;
  /** Present only when links are enabled globally AND for this affiliate. */
  link: string | null;
};

/** Products an affiliate may promote: visible, affiliate-enabled and with a rate. */
export async function getAffiliateCatalog(
  affiliateId: string,
  opts: { query?: string; mineOnly?: boolean } = {},
): Promise<{ items: CatalogItem[]; linksEnabled: boolean }> {
  const [settings, affiliate, visible] = await Promise.all([
    getSettings(),
    db().affiliate.findUniqueOrThrow({ where: { id: affiliateId }, select: { code: true, linkEnabled: true, status: true } }),
    visibleProductWhere(),
  ]);
  const enabled = linksActive(settings.affiliateLinksEnabled, affiliate.linkEnabled, affiliate.status);
  const rows = await db().product.findMany({
    where: {
      ...visible,
      affiliateEnabled: true,
      commissionRateBp: { not: null },
      ...(opts.mineOnly ? { affiliateLinks: { some: { affiliateId } } } : {}),
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    select: {
      id: true, slug: true, name: true, sku: true, thumb: true, images: true, description: true, metaDescription: true,
      price: true, salePrice: true, commissionRateBp: true, quantity: true, trackStock: true,
      _count: { select: { variants: { where: { isActive: true } } } },
      affiliateLinks: { where: { affiliateId }, select: { productId: true } },
    },
  });
  const q = opts.query?.trim();
  const items = rows
    .filter((p) => !q || matchesQuery(normalizeArabic(`${p.name} ${p.sku ?? ""}`), q))
    .map((p) => {
      const price = p.salePrice ?? p.price;
      const rateBp = p.commissionRateBp ?? 0;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        sku: p.sku,
        image: p.images[0] ?? p.thumb,
        images: p.images.length ? p.images : p.thumb ? [p.thumb] : [],
        description: plainExcerpt(p.description, 4000) || p.metaDescription || null,
        price,
        compareAtPrice: p.salePrice !== null ? p.price : null,
        rateBp,
        commissionPerPiece: applyRateBp(price, rateBp),
        inStock: !p.trackStock || p.quantity > 0,
        hasVariants: p._count.variants > 0,
        isMine: p.affiliateLinks.length > 0,
        link: enabled ? storeUrl(`/p/${p.slug}?ref=${affiliate.code}`) : null,
      };
    });
  return { items, linksEnabled: enabled };
}
