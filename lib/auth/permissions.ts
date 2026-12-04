import type { Role, StaffPermission } from "@/lib/generated/prisma/enums";

/** Grantable staff permissions, with the Arabic copy used in the team screen. Pure (client-safe). */
export const PERMISSIONS: readonly { key: StaffPermission; label: string; hint: string }[] = [
  { key: "affiliates_view", label: "عرض المسوّقين", hint: "قائمة المسوّقين وملف كل مسوّق وأرباحه" },
  { key: "affiliates_manage", label: "إدارة المسوّقين", hint: "قبول، رفض، إيقاف، تشغيل اللينك والملاحظات" },
  { key: "orders_view", label: "عرض الطلبات", hint: "كل الطلبات ببيانات العملاء كاملة" },
  { key: "orders_link", label: "ربط الطلبات", hint: "ربط طلب موجود في EasyOrders بمسوّق" },
  { key: "whatsapp_manage", label: "طلبات واتساب", hint: "استلام طلبات واتساب، إنشاء الطلب، ربطه أو إلغاؤه" },
  { key: "products_view", label: "عرض المنتجات", hint: "قائمة المنتجات والعمولات (من غير تعديل)" },
  { key: "products_sync", label: "مزامنة المنتجات", hint: "زرار المزامنة مع EasyOrders" },
];

/** Things only an owner can ever do (never grantable). */
export const OWNER_ONLY_LABELS = ["نسب العمولة", "الإعدادات", "السحب والمدفوعات", "إدارة الفريق"] as const;

/** Implied permissions: managing implies viewing. */
const IMPLIES: Partial<Record<StaffPermission, StaffPermission>> = {
  affiliates_manage: "affiliates_view",
  orders_link: "orders_view",
};

export function normalizePermissions(perms: readonly StaffPermission[]): StaffPermission[] {
  const set = new Set(perms);
  for (const p of perms) {
    const implied = IMPLIES[p];
    if (implied) set.add(implied);
  }
  return PERMISSIONS.map((p) => p.key).filter((k) => set.has(k));
}

export function hasPermission(user: { role: Role; permissions: readonly StaffPermission[] }, perm: StaffPermission): boolean {
  if (user.role === "owner") return true;
  if (user.role !== "staff") return false;
  return normalizePermissions(user.permissions).includes(perm);
}
