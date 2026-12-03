import type { MetadataRoute } from "next";
import { getArticleSlugs } from "@/lib/blog/queries";
import { getSitemapData } from "@/lib/catalog/queries";
import { STORE_URL } from "@/lib/site";

/** Store sitemap (a.com). Partners pages are private and excluded. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products, categories }, articles] = await Promise.all([getSitemapData(), getArticleSlugs()]);
  return [
    { url: STORE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${STORE_URL}/blog`, changeFrequency: "weekly", priority: 0.6 },
    ...articles.map((a) => ({ url: `${STORE_URL}/blog/${a.slug}`, lastModified: new Date(a.updatedAt), changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${STORE_URL}/track`, changeFrequency: "yearly", priority: 0.3 },
    ...categories.map((c) => ({ url: `${STORE_URL}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${STORE_URL}/p/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
