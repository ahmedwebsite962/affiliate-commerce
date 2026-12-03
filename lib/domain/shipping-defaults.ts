import type { Governorate } from "@/lib/validation/governorates";

/**
 * Starting shipping prices in EGP (owner: "put defaults, I'll edit them from the dashboard").
 * Seeded once; admin edits are never overwritten.
 */
export const DEFAULT_SHIPPING_EGP: Record<Governorate, number> = {
  القاهرة: 60,
  الجيزة: 60,
  القليوبية: 65,
  الإسكندرية: 70,
  الدقهلية: 70,
  الشرقية: 70,
  الغربية: 70,
  المنوفية: 70,
  البحيرة: 70,
  "كفر الشيخ": 70,
  دمياط: 70,
  بورسعيد: 75,
  الإسماعيلية: 75,
  السويس: 75,
  الفيوم: 80,
  "بني سويف": 80,
  المنيا: 80,
  أسيوط: 85,
  سوهاج: 85,
  قنا: 90,
  الأقصر: 90,
  أسوان: 90,
  "البحر الأحمر": 110,
  مطروح: 110,
  "الوادي الجديد": 110,
  "شمال سيناء": 120,
  "جنوب سيناء": 120,
};
