import type { AffiliateStatus } from "@/lib/generated/prisma/enums";

export const AFFILIATE_STATUS_LABEL: Record<AffiliateStatus, string> = {
  pending: "مستني الموافقة",
  active: "مفعّل",
  rejected: "مرفوض",
  suspended: "موقوف",
};
