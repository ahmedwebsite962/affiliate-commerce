import "server-only";
import { visibleProductWhere } from "@/lib/catalog/queries";
import { db } from "@/lib/db/prisma";
import { linkAccessState, type LinkAccessState } from "@/lib/domain/attribution";
import { matchesQuery, normalizeArabic } from "@/lib/domain/search";
import { plainExcerpt } from "@/lib/catalog/html";
import { applyRateBp } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { storeUrl } from "@/lib/site";

/** Selling methods the owner has switched on (links have their own state: `linkState`). */
export type SellingMethods = { whatsapp: boolean; directOrder: boolean };

export type CatalogVariant = { id: string; label: string; price: number; inStock: boolean };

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
  variants: CatalogVariant[];
  isMine: boolean;
  /** Copyable referral link; null until the link is active. */
  link: string | null;
  /** The affiliate's link for this product, shown (not copyable) while it awaits approval. */
  previewLink: string;
};

export async function getAffiliateCatalog(
  affiliateId: string,
  opts: { query?: string; mineOnly?: boolean } = {},
): Promise<{ items: CatalogItem[]; linkState: LinkAccessState; methods: SellingMethods }> {
  const [settings, affiliate, visible] = await Promise.all([
    getSettings(),
    db().affiliate.findUniqueOrThrow({ where: { id: affiliateId }, select: { code: true, linkEnabled: true, status: true } }),
    visibleProductWhere(),
  ]);
  const linkState = linkAccessState(settings.affiliateLinksEnabled, affiliate.linkEnabled, affiliate.status);
  const enabled = linkState === "active";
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
      variants: { where: { isActive: true }, orderBy: { createdAt: "asc" }, select: { id: true, label: true, price: true, salePrice: true, quantity: true } },
      affiliateLinks: { where: { affiliateId }, select: { productId: true } },
    },
  });
  const q = opts.query?.trim();
  const items = rows
    .filter((p) => !q || matchesQuery(normalizeArabic(`${p.name} ${p.sku ?? ""}`), q))
    .map((p) => {
      const price = p.salePrice ?? p.price;
      const rateBp = p.commissionRateBp ?? 0;
      const url = storeUrl(`/p/${p.slug}?ref=${affiliate.code}`);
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
        hasVariants: p.variants.length > 0,
        variants: p.variants.map((v) => ({
          id: v.id,
          label: v.label,
          price: v.salePrice ?? v.price,
          inStock: !p.trackStock || v.quantity > 0,
        })),
        isMine: p.affiliateLinks.length > 0,
        link: enabled ? url : null,
        previewLink: url,
      };
    });
  return {
    items,
    linkState,
    methods: { whatsapp: settings.affiliateWhatsappEnabled, directOrder: settings.affiliateDirectOrdersEnabled },
  };
}
