import { z } from "zod";
import { EGYPT_GOVERNORATES } from "./governorates";

/** Egyptian mobile: 01[0125]XXXXXXXX (11 digits). Arabic-Indic digits are normalized first. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]/g, "");
}

export const egyptPhoneSchema = z
  .string()
  .transform(normalizeDigits)
  .transform((v) => v.replace(/^\+?20(?=1)/, "0"))
  .pipe(z.string().regex(/^01[0125]\d{8}$/, "رقم موبايل مصري غير صحيح (مثال: 01012345678)"));

export const loginSchema = z.object({
  email: z.email("البريد الإلكتروني غير صحيح").trim().toLowerCase(),
  password: z.string().min(1, "اكتب كلمة المرور"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(3, "اكتب اسمك بالكامل").max(80),
  email: z.email("البريد الإلكتروني غير صحيح").trim().toLowerCase(),
  phone: egyptPhoneSchema,
  governorate: z.enum(EGYPT_GOVERNORATES, "اختر المحافظة"),
  password: z.string().min(8, "كلمة المرور 8 حروف على الأقل").max(72),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

/** Google sign-up: name/e-mail come from Google, we still need phone + governorate. */
export const completeProfileSchema = registerSchema.pick({ fullName: true, phone: true, governorate: true });
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
