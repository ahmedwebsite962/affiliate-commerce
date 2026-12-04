import { z } from "zod";

const nullableString = z.string().nullish().transform((v) => v ?? null);
const money = z.coerce.number().finite().nonnegative();

export const eoCategoryRefSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  slug: z.string().optional(),
});

export const eoProductSummarySchema = z.object({
  id: z.string(),
  updated_at: z.string().optional(),
  name: z.string(),
  slug: z.string(),
  price: money,
  sale_price: money.nullish(),
  description: nullableString,
  thumb: nullableString,
  images: z.array(z.string()).nullish(),
  position: z.number().int().nullish(),
  hidden: z.boolean().nullish(),
  quantity: z.number().int().nullish(),
  track_stock: z.boolean().nullish(),
});
export type EoProductSummary = z.infer<typeof eoProductSummarySchema>;

export const eoVariationPropSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  value: z.string().nullish(),
  variation_id: z.string().nullish(),
});

export const eoVariationSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string().nullish(),
  props: z.array(eoVariationPropSchema).nullish(),
});

const eoVariantPropRefSchema = z.object({
  variation: z.union([z.string(), z.object({ id: z.string(), name: z.string().nullish() })]).nullish(),
  variation_prop: z
    .union([z.string(), z.object({ id: z.string(), name: z.string().nullish(), value: z.string().nullish() })])
    .nullish(),
});

export const eoVariantSchema = z.object({
  id: z.string(),
  price: money.nullish(),
  sale_price: money.nullish(),
  quantity: z.number().int().nullish(),
  variation_props: z.array(eoVariantPropRefSchema).nullish(),
});
export type EoVariant = z.infer<typeof eoVariantSchema>;
export type EoVariation = z.infer<typeof eoVariationSchema>;

export const eoProductDetailSchema = eoProductSummarySchema.extend({
  sku: nullableString,
  meta_description: nullableString,
  categories: z.array(eoCategoryRefSchema).nullish(),
  variations: z.array(eoVariationSchema).nullish(),
  variants: z.array(eoVariantSchema).nullish(),
});
export type EoProductDetail = z.infer<typeof eoProductDetailSchema>;

export const eoProductPageSchema = z.object({
  data: z.array(eoProductSummarySchema),
  page: z.number().int().optional(),
  next_page: z.number().int().nullish(),
  total: z.number().int().optional(),
  totalPages: z.number().int().optional(),
});

export const eoCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  thumb: nullableString,
  parent_id: nullableString,
  position: z.number().int().nullish(),
  hidden: z.boolean().nullish(),
  show_in_header: z.boolean().nullish(),
});
export type EoCategory = z.infer<typeof eoCategorySchema>;

export const eoCategoryListSchema = z.union([
  z.array(eoCategorySchema),
  z.object({ data: z.array(eoCategorySchema) }).transform((v) => v.data),
]);

export const PRODUCT_LIST_FIELDS = [
  "id",
  "updated_at",
  "name",
  "slug",
  "price",
  "sale_price",
  "description",
  "thumb",
  "images",
  "position",
  "hidden",
  "quantity",
  "track_stock",
] as const;

export const eoOrderCreatedSchema = z.object({
  id: z.string(),
  order_number: z.union([z.string(), z.number()]).nullish(),
  status: z.string(),
  product_cost: money.nullish(),
  shipping_cost: money.nullish(),
  total_cost: money.nullish(),
});

export const eoOrderSchema = z.object({
  id: z.string(),
  short_id: z.union([z.string(), z.number()]).nullish(),
  status: z.string(),
  created_at: z.string().nullish(),
  updated_at: z.string().nullish(),
  cost: money.nullish(),
  shipping_cost: money.nullish(),
  total_cost: money.nullish(),
  full_name: nullableString,
  phone: nullableString,
  phone_alt: nullableString,
  government: nullableString,
  address: nullableString,
  payment_method: nullableString,
  utm_source: nullableString,
  metadata: z.object({ referral_code: z.string().nullish() }).passthrough().nullish(),
  cart_items: z
    .array(
      z.object({
        product_id: z.string(),
        variant_id: z.string().nullish(),
        price: money,
        quantity: z.number().int().positive(),
      }),
    )
    .nullish(),
});
