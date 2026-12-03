import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/prisma";
import { matchesQuery, normalizeArabic } from "@/lib/domain/search";
import type { Prisma } from "@/lib/generated/prisma/client";
import { plainExcerpt, sanitizeDescription } from "./html";
import { CATALOG_CACHE_TAG } from "./sync";
import type { CategoryRef, StoreCategory, StoreProductCard, StoreProductDetail } from "./types";

/*
 * Store read model. Everything here is cached ("use cache") and tagged with
 * CATALOG_CACHE_TAG; the catalog sync revalidates the tag. Only ACTIVE products are exposed.
 */

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  price: true,
  salePrice: true,
  thumb: true,
  images: true,
  quantity: true,
  trackStock: true,
  description: true,
  metaDescription: true,
  _count: { select: { variants: { where: { isActive: true } } } },
  categories: {
    select: {
      category: {
        select: {
          slug: true,
          name: true,
          isActive: true,
          showInStore: true,
          parent: { select: { slug: true, name: true, isActive: true, showInStore: true, parentId: true } },
          parentId: true,
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toCard(p: CardRow): StoreProductCard {
  const cats = p.categories.map((c) => c.category).filter((c) => c.isActive && c.showInStore);
  // Most specific category first (one with a parent), for the card label.
  const label = cats.find((c) => c.parentId) ?? cats[0] ?? null;
  const top = new Set<string>();
  for (const c of cats) {
    if (!c.parentId) top.add(c.slug);
    else if (c.parent && c.parent.isActive && c.parent.showInStore && !c.parent.parentId) top.add(c.parent.slug);
  }
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.salePrice ?? p.price,
    compareAtPrice: p.salePrice !== null ? p.price : null,
    image: p.images[0] ?? p.thumb,
    category: label ? { slug: label.slug, name: label.name } : null,
    topCategorySlugs: [...top],
    inStock: !p.trackStock || p.quantity > 0,
    hasVariants: p._count.variants > 0,
    excerpt: p.metaDescription?.trim() || plainExcerpt(p.description),
  };
}

/**
 * Which products the store shows. Products hidden in the EasyOrders storefront are shown only
 * while settings.show_hidden_products is on. Settings changes must revalidate CATALOG_CACHE_TAG.
 */
export async function visibleProductWhere(): Promise<Prisma.ProductWhereInput> {
  const settings = await db().settings.findUnique({ where: { id: 1 }, select: { showHiddenProducts: true } });
  return settings?.showHiddenProducts ? { isActive: true } : { isActive: true, eoHidden: false };
}

/** Top-level store categories that currently have products, ordered by position then size. */
export async function getStoreCategories(): Promise<StoreCategory[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const activeProduct = await visibleProductWhere();

  const cats = await db().category.findMany({
    where: { isActive: true, showInStore: true, parentId: null },
    select: {
      slug: true,
      name: true,
      thumb: true,
      position: true,
      products: { where: { product: activeProduct }, select: { productId: true } },
      children: {
        where: { isActive: true, showInStore: true },
        select: { products: { where: { product: activeProduct }, select: { productId: true } } },
      },
    },
  });

  return cats
    .map((c) => {
      const ids = new Set(c.products.map((p) => p.productId));
      for (const child of c.children) for (const p of child.products) ids.add(p.productId);
      return { slug: c.slug, name: c.name, thumb: c.thumb, position: c.position, productCount: ids.size };
    })
    .filter((c) => c.productCount > 0)
    .sort((a, b) => a.position - b.position || b.productCount - a.productCount)
    .map(({ position: _p, ...c }) => {
      void _p;
      return c;
    });
}

/** All active products for the home page, in storefront order. */
export async function getStoreProducts(): Promise<StoreProductCard[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const activeProduct = await visibleProductWhere();

  const rows = await db().product.findMany({
    where: activeProduct,
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    select: cardSelect,
  });
  return rows.map(toCard);
}

export type CategoryPageData = {
  category: CategoryRef & { thumb: string | null; parent: CategoryRef | null };
  subcategories: StoreCategory[];
  products: StoreProductCard[];
};

export async function getCategoryPage(slug: string): Promise<CategoryPageData | null> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const activeProduct = await visibleProductWhere();

  const category = await db().category.findFirst({
    where: { slug, isActive: true, showInStore: true },
    select: {
      id: true,
      slug: true,
      name: true,
      thumb: true,
      parent: { select: { slug: true, name: true } },
      children: {
        where: { isActive: true, showInStore: true },
        orderBy: { position: "asc" },
        select: {
          id: true,
          slug: true,
          name: true,
          thumb: true,
          products: { where: { product: activeProduct }, select: { productId: true } },
        },
      },
    },
  });
  if (!category) return null;

  const categoryIds = [category.id, ...category.children.map((c) => c.id)];
  const rows = await db().product.findMany({
    where: { ...activeProduct, categories: { some: { categoryId: { in: categoryIds } } } },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    select: cardSelect,
  });

  return {
    category: { slug: category.slug, name: category.name, thumb: category.thumb, parent: category.parent },
    subcategories: category.children
      .map((c) => ({ slug: c.slug, name: c.name, thumb: c.thumb, productCount: c.products.length }))
      .filter((c) => c.productCount > 0),
    products: rows.map(toCard),
  };
}

export async function getProductDetail(slug: string): Promise<StoreProductDetail | null> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG, `product:${slug}`);
  cacheLife("hours");
  const activeProduct = await visibleProductWhere();

  const p = await db().product.findFirst({
    where: { slug, ...activeProduct },
    select: {
      ...cardSelect,
      sku: true,
      updatedAt: true,
      variants: {
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
        select: { id: true, label: true, price: true, salePrice: true, quantity: true },
      },
    },
  });
  if (!p) return null;

  const card = toCard(p);
  const cats = p.categories.map((c) => c.category).filter((c) => c.isActive && c.showInStore);
  return {
    ...card,
    images: p.images.length ? p.images : p.thumb ? [p.thumb] : [],
    descriptionHtml: sanitizeDescription(p.description),
    metaDescription: p.metaDescription?.trim() || plainExcerpt(p.description, 155) || p.name,
    sku: p.sku,
    categories: cats.map((c) => ({ slug: c.slug, name: c.name })),
    variants: p.variants.map((v) => ({
      id: v.id,
      label: v.label,
      price: v.salePrice ?? v.price,
      compareAtPrice: v.salePrice !== null ? v.price : null,
      inStock: !p.trackStock || v.quantity > 0,
    })),
    updatedAt: p.updatedAt.toISOString(),
  };
}

/** Related products: same top-level category, excluding the product itself. */
export async function getRelatedProducts(slug: string, limit = 4): Promise<StoreProductCard[]> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");

  const all = await getStoreProducts();
  const self = all.find((p) => p.slug === slug);
  if (!self) return [];
  const same = all.filter((p) => p.slug !== slug && p.topCategorySlugs.some((s) => self.topCategorySlugs.includes(s)));
  const fill = all.filter((p) => p.slug !== slug && !same.includes(p));
  return [...same, ...fill].slice(0, limit);
}

/** Slugs to prerender at build time (most prominent products). Never empty. */
export async function getPrerenderProductSlugs(limit = 24): Promise<string[]> {
  const activeProduct = await visibleProductWhere();
  const rows = await db().product.findMany({
    where: activeProduct,
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    take: limit,
    select: { slug: true },
  });
  return rows.map((r) => r.slug);
}

export async function getPrerenderCategorySlugs(): Promise<string[]> {
  return (await getStoreCategories()).map((c) => c.slug);
}

/** In-memory search over the cached catalog (a few hundred products). */
export async function searchProducts(query: string, limit = 60): Promise<StoreProductCard[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const products = await getStoreProducts();
  return products.filter((p) => matchesQuery(normalizeArabic(p.name), q)).slice(0, limit);
}

/** Slugs + last-modified dates for sitemap.xml. */
export async function getSitemapData(): Promise<{
  products: { slug: string; updatedAt: Date }[];
  categories: { slug: string }[];
}> {
  "use cache";
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife("hours");
  const [products, categories] = await Promise.all([
    db().product.findMany({
      where: await visibleProductWhere(),
      select: { slug: true, updatedAt: true },
      orderBy: { position: "asc" },
    }),
    getStoreCategories(),
  ]);
  return { products, categories: categories.map((c) => ({ slug: c.slug })) };
}
