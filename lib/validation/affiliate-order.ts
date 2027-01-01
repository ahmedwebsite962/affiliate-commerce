import { z } from "zod";
import { MAX_QTY_PER_LINE } from "@/lib/cart/limits";
import { egyptPhoneSchema, normalizeDigits } from "@/lib/validation/auth";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

/** The affiliate places a customer's order from the catalog (source `affiliate_order`). */
export const affiliateOrderSchema = z.object({
  idempotencyKey: z.uuid(),
  productId: z.uuid(),
  variantId: z
    .string()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.uuid().nullable()),
  qty: z.coerce.number().int("الكمية لازم تكون رقم صحيح").min(1, "الكمية غلط").max(MAX_QTY_PER_LINE, `أقصى كمية ${MAX_QTY_PER_LINE}`),
  fullName: z.string().trim().min(3, "اكتب اسم العميل بالكامل").max(80),
  phone: egyptPhoneSchema,
  phoneAlt: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(egyptPhoneSchema.nullable()),
  governorate: z.enum(EGYPT_GOVERNORATES, "اختر المحافظة"),
  address: z.string().trim().min(10, "اكتب العنوان بالتفصيل (المنطقة، الشارع، رقم العمارة)").max(300),
  note: z
    .string()
    .trim()
    .max(300)
    .transform((v) => (v === "" ? null : v)),
  /** Selling price per piece in EGP (at least the store price). */
  sellPrice: z
    .string()
    .transform((v) => Number(normalizeDigits(v).replace(/[,٫]/, ".")))
    .pipe(z.number("اكتب سعر البيع").positive("اكتب سعر البيع").max(1_000_000)),
});

export type AffiliateOrderInput = z.input<typeof affiliateOrderSchema>;
