import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { plainExcerpt } from "@/lib/catalog/html";
import { serverEnv } from "@/lib/env";
import { fetchArticles, type EoArticle } from "@/lib/integrations/easyorders/blog";
import { sanitizeArticle } from "./html";

export const BLOG_CACHE_TAG = "blog";

export type ArticleCard = {
  slug: string;
  title: string;
  excerpt: string;
  image: string | null;
  publishedAt: string;
  category: { name: string; slug: string } | null;
};

export type ArticleDetail = ArticleCard & {
  html: string;
  metaDescription: string;
  updatedAt: string;
  keywords: string[];
};

function origin(): string | null {
  return serverEnv().EASYORDERS_STOREFRONT_ORIGIN || null;
}

/** EasyOrders stores tags as free text, often one comma-separated string. */
function splitTags(tags: readonly string[] | null | undefined): string[] {
  return [...new Set((tags ?? []).flatMap((t) => t.split(/[،,]/)).map((t) => t.trim()).filter(Boolean))].slice(0, 12);
}

function toCard(a: EoArticle): ArticleCard {
  const c = a.categories?.[0];
  return {
    slug: a.slug,
    title: a.title,
    excerpt: a.description?.trim() || plainExcerpt(a.content ?? null, 180),
    image: a.thumbnail ?? null,
    publishedAt: a.created_at,
    category: c ? { name: c.name, slug: c.slug } : null,
  };
}

const LIST_FIELDS = "id,created_at,updated_at,title,slug,description,thumbnail,published";

/** Latest published articles (home section, blog index). Empty on any upstream failure. */
export async function getLatestArticles(limit = 5): Promise<ArticleCard[]> {
  "use cache";
  cacheTag(BLOG_CACHE_TAG);
  cacheLife("hours");
  const o = origin();
  if (!o) return [];
  try {
    const { data } = await fetchArticles(o, { limit, fields: LIST_FIELDS });
    return data.map(toCard);
  } catch (e) {
    console.error("[blog] latest articles failed", e instanceof Error ? e.message : e);
    return [];
  }
}

export async function getArticlePage(page: number, perPage = 12): Promise<{ articles: ArticleCard[]; totalPages: number }> {
  "use cache";
  cacheTag(BLOG_CACHE_TAG);
  cacheLife("hours");
  const o = origin();
  if (!o) return { articles: [], totalPages: 0 };
  try {
    const { data, totalPages } = await fetchArticles(o, { page, limit: perPage, fields: LIST_FIELDS });
    return { articles: data.map(toCard), totalPages };
  } catch (e) {
    console.error("[blog] article page failed", e instanceof Error ? e.message : e);
    return { articles: [], totalPages: 0 };
  }
}

export async function getArticle(slug: string): Promise<ArticleDetail | null> {
  "use cache";
  cacheTag(BLOG_CACHE_TAG);
  cacheLife("hours");
  const o = origin();
  if (!o || !/^[\w؀-ۿ-]{1,200}$/.test(slug)) return null;
  try {
    const { data } = await fetchArticles(o, { slug, limit: 1 });
    const a = data[0];
    if (!a) return null;
    const card = toCard(a);
    return {
      ...card,
      html: sanitizeArticle(a.content),
      metaDescription: a.meta_description?.trim() || card.excerpt,
      updatedAt: a.updated_at ?? a.created_at,
      keywords: splitTags(a.tags),
    };
  } catch (e) {
    console.error("[blog] article failed", e instanceof Error ? e.message : e);
    return null;
  }
}

/** All article slugs for the sitemap / prerender (paged, max 500). */
export async function getArticleSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(BLOG_CACHE_TAG);
  cacheLife("hours");
  const o = origin();
  if (!o) return [];
  try {
    const out: { slug: string; updatedAt: string }[] = [];
    for (let page = 1; page <= 5; page++) {
      const { data, totalPages } = await fetchArticles(o, { page, limit: 100, fields: "slug,created_at,updated_at" });
      out.push(...data.map((a) => ({ slug: a.slug, updatedAt: a.updated_at ?? a.created_at })));
      if (page >= totalPages) break;
    }
    return out;
  } catch {
    return [];
  }
}
