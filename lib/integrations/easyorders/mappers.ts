import { egpToPiasters } from "@/lib/money";
import type {
  PlatformCategory,
  PlatformProductDetail,
  PlatformProductSummary,
  PlatformVariant,
} from "../platform";
import type { EoCategory, EoProductDetail, EoProductSummary, EoVariant, EoVariation } from "./types";

export function normalizeSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function parseDate(v: string | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const EO_ASSET_ORIGIN = "https://app.easy-orders.net";

export function absoluteImage(src: string | null | undefined): string | null {
  const t = src?.trim();
  if (!t) return null;
  if (/^https:\/\//i.test(t)) return t;
  if (t.startsWith("//")) return `https:${t}`;
  if (t.startsWith("/") && !t.includes("..")) return `${EO_ASSET_ORIGIN}${t}`;
  return null;
}

function uniqueImages(thumb: string | null, images: readonly string[] | null | undefined): string[] {
  const out: string[] = [];
  for (const raw of [...(images ?? []), ...(thumb ? [thumb] : [])]) {
    const src = absoluteImage(raw);
    if (src && !out.includes(src)) out.push(src);
  }
  return out;
}

function effectiveSale(price: number, sale: number | null | undefined): number | null {
  if (sale === null || sale === undefined || sale <= 0) return null;
  const p = egpToPiasters(price);
  const s = egpToPiasters(sale);
  return s < p ? s : null;
}

export function mapCategory(c: EoCategory): PlatformCategory {
  return {
    externalId: c.id,
    name: c.name.trim(),
    slug: normalizeSlug(c.slug) || c.id,
    thumb: absoluteImage(c.thumb),
    parentExternalId: c.parent_id,
    position: c.position ?? 0,
  };
}

export function mapProductSummary(p: EoProductSummary): PlatformProductSummary {
  return {
    externalId: p.id,
    updatedAt: parseDate(p.updated_at),
    name: p.name.trim(),
    slug: normalizeSlug(p.slug) || p.id,
    price: egpToPiasters(p.price),
    salePrice: effectiveSale(p.price, p.sale_price),
    descriptionHtml: p.description?.trim() || null,
    thumb: absoluteImage(p.thumb),
    images: uniqueImages(p.thumb, p.images),
    position: p.position ?? 0,
    hidden: p.hidden ?? false,
    quantity: p.quantity ?? 0,
    trackStock: p.track_stock ?? false,
  };
}

function refId(ref: string | { id: string } | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}

export function mapVariant(v: EoVariant, variations: readonly EoVariation[], productPrice: number): PlatformVariant {
  const variationName = new Map(variations.map((x) => [x.id, x.name]));
  const propLabel = new Map<string, string>();
  for (const variation of variations) {
    for (const prop of variation.props ?? []) {
      propLabel.set(prop.id, (prop.name ?? prop.value ?? "").trim());
    }
  }

  const props: { name: string; value: string }[] = [];
  for (const vp of v.variation_props ?? []) {
    const variationId = refId(vp.variation);
    const propId = refId(vp.variation_prop);
    const embeddedValue =
      vp.variation_prop && typeof vp.variation_prop === "object"
        ? (vp.variation_prop.name ?? vp.variation_prop.value ?? null)
        : null;
    const value = (propId ? propLabel.get(propId) : undefined) ?? embeddedValue ?? "";
    const name = (variationId ? variationName.get(variationId) : undefined) ?? "";
    if (value) props.push({ name, value });
  }

  const price = v.price ?? productPrice;
  return {
    externalId: v.id,
    label: props.map((p) => p.value).join(" / ") || "افتراضي",
    props,
    price: egpToPiasters(price),
    salePrice: effectiveSale(price, v.sale_price),
    quantity: v.quantity ?? 0,
  };
}

export function sanitizeRaw(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === "expense" || k === "description" || /cost|expense/i.test(k)) continue;
    out[k] = v;
  }
  return out;
}

export function mapProductDetail(p: EoProductDetail, raw: unknown): PlatformProductDetail {
  const variations = p.variations ?? [];
  return {
    ...mapProductSummary(p),
    sku: p.sku?.trim() || null,
    metaDescription: p.meta_description?.trim() || null,
    categoryExternalIds: (p.categories ?? []).map((c) => c.id),
    variants: (p.variants ?? []).map((v) => mapVariant(v, variations, p.price)),
    raw: sanitizeRaw(raw),
  };
}
