/** WhatsApp manual-order helpers. Pure. */

export function whatsappRef(number: number): string {
  return `WA-${number}`;
}

/** "WA-12" / "wa12" / "12" → 12 */
export function parseWhatsappRef(raw: string): number | null {
  const m = /^(?:wa-?)?(\d{1,9})$/i.exec(raw.trim());
  return m ? Number(m[1]) : null;
}

/** Prefilled Arabic message the affiliate sends to the owner, with blanks for the customer details. */
export function buildWhatsappMessage(input: {
  ref: string;
  productName: string;
  sku: string | null;
  variantLabel: string | null;
  affiliateCode: string;
}): string {
  return [
    `طلب جديد ${input.ref}`,
    `المنتج: ${input.productName}`,
    input.sku ? `SKU: ${input.sku}` : null,
    input.variantLabel ? `النوع: ${input.variantLabel}` : null,
    `كود المسوّق: ${input.affiliateCode}`,
    "",
    "بيانات العميل:",
    "الاسم: ",
    "الموبايل: ",
    "المحافظة: ",
    "العنوان بالتفصيل: ",
    "الكمية: ",
    input.variantLabel ? null : "النوع (لو فيه): ",
    "سعر البيع للقطعة: ",
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
}

/** wa.me deep link. `phone` in international format without "+" (e.g. 2010xxxxxxxx). */
export function waMeUrl(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Egyptian mobile → international digits for wa.me ("01012345678" → "201012345678"). */
export function toInternationalEg(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  if (/^01[0125]\d{8}$/.test(d)) return `2${d}`;
  if (/^201[0125]\d{8}$/.test(d)) return d;
  return null;
}
