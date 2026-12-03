import { z } from "zod";
import { egyptPhoneSchema } from "@/lib/validation/auth";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

import { MAX_LINES, MAX_QTY_PER_LINE } from "@/lib/cart/limits";

export { MAX_LINES, MAX_QTY_PER_LINE };

export const cartLineSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid().nullable(),
  qty: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});
export type CartLineInput = z.infer<typeof cartLineSchema>;

export const cartSchema = z.array(cartLineSchema).min(1, "السلة فاضية").max(MAX_LINES);

export const checkoutSchema = z.object({
  idempotencyKey: z.uuid(),
  fullName: z.string().trim().min(3, "اكتب الاسم بالكامل").max(80),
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
  lines: cartSchema,
  /** Honeypot: real users never fill it. */
  website: z.string().max(0).optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
