import "server-only";
import { z } from "zod";

/*
 * EasyOrders blog ("إدارة المدونات") — read through the PUBLIC storefront API, the same one the
 * EasyOrders storefront uses (no API key; the store is identified by the `Origin` header).
 * Not part of the documented external-apps API (verified 2026-12-04), so every call degrades
 * gracefully: on any failure the store shows no articles instead of erroring.
 *   GET https://api.easy-orders.net/api/v1/articles?page&limit&sort=created_at,DESC
 *       &join=categories&filter=published||eq||true[&filter=slug||eq||<slug>]
 */

const STOREFRONT_API = "https://api.easy-orders.net/api/v1";

const eoArticleSchema = z.object({
  id: z.string(),
  created_at: z.string(),
  updated_at: z.string().nullish(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullish(),
  content: z.string().nullish(),
  meta_description: z.string().nullish(),
  thumbnail: z.string().nullish(),
  tags: z.array(z.string()).nullish(),
  published: z.boolean().nullish(),
  categories: z.array(z.object({ id: z.string(), name: z.string(), slug: z.string() })).nullish(),
});
export type EoArticle = z.infer<typeof eoArticleSchema>;

const eoArticlePageSchema = z.object({
  data: z.array(eoArticleSchema),
  total: z.number().int().optional(),
  totalPages: z.number().int().optional(),
});

export type ArticleQuery = { page?: number; limit?: number; slug?: string; fields?: string };

export async function fetchArticles(
  origin: string,
  query: ArticleQuery = {},
): Promise<{ data: EoArticle[]; total: number; totalPages: number }> {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 12),
    sort: "created_at,DESC",
    join: "categories",
  });
  params.append("filter", "published||eq||true");
  if (query.slug) params.append("filter", `slug||eq||${query.slug}`);
  if (query.fields) params.set("fields", query.fields);

  const res = await fetch(`${STOREFRONT_API}/articles?${params}`, {
    headers: { Origin: origin, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`EasyOrders articles HTTP ${res.status}`);
  const parsed = eoArticlePageSchema.parse(await res.json());
  return { data: parsed.data, total: parsed.total ?? parsed.data.length, totalPages: parsed.totalPages ?? 1 };
}
