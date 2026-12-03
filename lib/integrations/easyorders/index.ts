import "server-only";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { egpToPiasters, piastersToEgp } from "@/lib/money";
import type {
  CommercePlatform,
  PlatformCategory,
  PlatformOrder,
  PlatformOrderCreated,
  PlatformOrderInput,
  PlatformProductDetail,
  PlatformProductSummary,
} from "../platform";
import { EasyOrdersHttpClient } from "./client";
import { mapCategory, mapProductDetail, mapProductSummary } from "./mappers";
import {
  PRODUCT_LIST_FIELDS,
  eoCategoryListSchema,
  eoOrderCreatedSchema,
  eoOrderSchema,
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

  async createOrder(input: PlatformOrderInput): Promise<PlatformOrderCreated> {
    const body = {
      full_name: input.customer.fullName,
      phone: input.customer.phone,
      ...(input.customer.phoneAlt ? { phone_alt: input.customer.phoneAlt } : {}),
      address: input.customer.address,
      government: input.customer.governorate,
      payment_method: input.paymentMethod,
      shipping_cost: piastersToEgp(input.shippingCost),
      products: input.items.map((i) => ({
        product_id: i.productExternalId,
        ...(i.variantExternalId ? { variant_id: i.variantExternalId } : {}),
        quantity: i.quantity,
        price: piastersToEgp(i.unitPrice),
      })),
      ...(input.note ? { note: input.note } : {}),
      ref: input.reference,
    };
    const res = await this.http.request("/orders", { method: "POST", body, schema: eoOrderCreatedSchema });
    const shipping = egpToPiasters(res.shipping_cost ?? 0);
    const productsTotal = egpToPiasters(res.product_cost ?? 0);
    return {
      externalId: res.id,
      number: res.order_number !== null && res.order_number !== undefined ? String(res.order_number) : null,
      status: res.status,
      productsTotal,
      shippingCost: shipping,
      total: res.total_cost !== null && res.total_cost !== undefined ? egpToPiasters(res.total_cost) : productsTotal + shipping,
    };
  }

  async getOrder(externalId: string): Promise<PlatformOrder> {
    const res = await this.http.request(`/orders/${encodeURIComponent(externalId)}`, { schema: eoOrderSchema });
    const shipping = egpToPiasters(res.shipping_cost ?? 0);
    const productsTotal = egpToPiasters(res.cost ?? 0);
    return {
      externalId: res.id,
      number: res.short_id !== null && res.short_id !== undefined ? String(res.short_id) : null,
      status: res.status,
      createdAt: res.created_at ? new Date(res.created_at) : null,
      updatedAt: res.updated_at ? new Date(res.updated_at) : null,
      productsTotal,
      shippingCost: shipping,
      total: res.total_cost !== null && res.total_cost !== undefined ? egpToPiasters(res.total_cost) : productsTotal + shipping,
      customer: {
        fullName: res.full_name ?? "",
        phone: res.phone ?? "",
        phoneAlt: res.phone_alt || null,
        governorate: res.government ?? "",
        address: res.address ?? "",
      },
      items: (res.cart_items ?? []).map((c) => ({
        productExternalId: c.product_id,
        variantExternalId: c.variant_id ?? null,
        quantity: c.quantity,
        unitPrice: egpToPiasters(c.price),
      })),
      referralCode: res.metadata?.referral_code?.trim() || res.utm_source?.trim() || null,
      paymentMethod: res.payment_method ?? null,
    };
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
