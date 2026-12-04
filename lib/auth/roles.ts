import type { AffiliateStatus, Role } from "@/lib/generated/prisma/enums";

export const STAFF_ROLES: readonly Role[] = ["owner", "staff"];

export function isStaffRole(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

export function canManageMoney(role: Role): boolean {
  return role === "owner";
}

export function homePathFor(role: Role, affiliateStatus: AffiliateStatus | null): string {
  if (isStaffRole(role)) return "/admin/dashboard";
  if (affiliateStatus === "active") return "/dashboard";
  return "/pending-approval";
}
