import "server-only";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import type { CommercePlatform, PlatformCategory, PlatformProductDetail, PlatformProductSummary } from "../platform";
import { EasyOrdersHttpClient } from "./client";
import { mapCategory, mapProductDetail, mapProductSummary } from "./mappers";
import {
  PRODUCT_LIST_FIELDS,
  eoCategoryListSchema,
  eoProductDetailSchema,
  eoProductPageSchema,
} from "./types";

const PAGE_SIZE = 300;
const MAX_PAGES = 50;

export class EasyOrdersPlatform implements CommercePlatform {
  readonly name = "easyorders";

  constructor(private readonly http: EasyOrdersHttpClient) {}

  async listCategories(): Promise<PlatformCategory[]> {
    const rows = await this.http.request("/categories", {
      query: { limit: 500 },
      schema: eoCategoryListSchema,
    });
    // The endpoint returns children both nested and at top level: dedupe by id.
    const byId = new Map<string, PlatformCategory>();
    for (const row of rows) byId.set(row.id, mapCategory(row));
    return [...byId.values()];
  }

  async listProducts(): Promise<PlatformProductSummary[]> {
    const out: PlatformProductSummary[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await this.http.request("/products", {
        query: { limit: PAGE_SIZE, page, fields: PRODUCT_LIST_FIELDS },
        schema: eoProductPageSchema,
      });
      out.push(...res.data.map(mapProductSummary));
      const totalPages = res.totalPages ?? 1;
      if (res.data.length === 0 || page >= totalPages || !res.next_page) break;
    }
    return out;
  }

  async getProduct(externalId: string): Promise<PlatformProductDetail> {
    const raw = await this.http.request(`/products/${encodeURIComponent(externalId)}`, {
      query: { join: "Variations.Props,Variants.VariationProps" },
      schema: z.unknown(),
    });
    const parsed = eoProductDetailSchema.parse(raw);
    return mapProductDetail(parsed, raw);
  }
}

let instance: EasyOrdersPlatform | null = null;

/** The app's commerce backend. Swap the implementation here to change platforms. */
export function commercePlatform(): CommercePlatform {
  if (!instance) {
    const env = serverEnv();
    instance = new EasyOrdersPlatform(
      new EasyOrdersHttpClient({ apiKey: env.EASYORDERS_API_KEY, baseUrl: env.EASYORDERS_API_BASE }),
    );
  }
  return instance;
}
