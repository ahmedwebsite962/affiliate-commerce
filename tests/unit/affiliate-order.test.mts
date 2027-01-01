import { describe, expect, it } from "vitest";
import { affiliateOrderSchema } from "@/lib/validation/affiliate-order";

const base = {
  idempotencyKey: "0b7c8e2a-6a44-4d7e-9a8b-2f0e1c3d4b5a",
  productId: "5f0d7a9e-1c2b-4e3f-8a9b-0c1d2e3f4a5b",
  variantId: "",
  qty: "2",
  fullName: "محمد أحمد علي",
  phone: "01012345678",
  phoneAlt: "",
  governorate: "القاهرة",
  address: "مدينة نصر، شارع عباس العقاد، عمارة 5",
  note: "",
  sellPrice: "١٢٠٫٥",
};

describe("affiliate order form", () => {
  it("accepts a valid order and normalizes Arabic digits", () => {
    const r = affiliateOrderSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.sellPrice).toBe(120.5);
    expect(r.data.qty).toBe(2);
    expect(r.data.variantId).toBeNull();
    expect(r.data.phoneAlt).toBeNull();
    expect(r.data.note).toBeNull();
  });

  it("rejects bad input field by field", () => {
    const issues = (over: Record<string, string>) => {
      const r = affiliateOrderSchema.safeParse({ ...base, ...over });
      return r.success ? [] : r.error.issues.map((i) => i.path[0]);
    };
    expect(issues({ qty: "0" })).toContain("qty");
    expect(issues({ qty: "21" })).toContain("qty");
    expect(issues({ phone: "12345" })).toContain("phone");
    expect(issues({ address: "قصير" })).toContain("address");
    expect(issues({ governorate: "باريس" })).toContain("governorate");
    expect(issues({ sellPrice: "" })).toContain("sellPrice");
    expect(issues({ sellPrice: "abc" })).toContain("sellPrice");
  });
});
