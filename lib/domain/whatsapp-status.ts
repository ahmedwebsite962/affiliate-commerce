import type { WhatsappRequestStatus } from "@/lib/generated/prisma/enums";

export const WA_STATUS_LABEL: Record<WhatsappRequestStatus, string> = {
  awaiting_details: "مستني بيانات العميل",
  created: "اتعمل الطلب",
  cancelled: "اتلغى",
};
