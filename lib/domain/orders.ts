import type { OrderStage } from "@/lib/generated/prisma/enums";

export const STAGE_LABEL: Record<OrderStage, string> = {
  new: "قيد المراجعة",
  confirmed: "تم التأكيد",
  preparing: "تم التأكيد",
  shipped: "جاري الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  refused: "مرتجع",
  returned: "مرتجع",
};

export const TRACKING_STEPS: readonly { stage: OrderStage; label: string }[] = [
  { stage: "new", label: "قيد المراجعة" },
  { stage: "confirmed", label: "تم التأكيد" },
  { stage: "shipped", label: "جاري الشحن" },
  { stage: "delivered", label: "تم التسليم" },
];

const STEP_INDEX: Record<OrderStage, number> = {
  new: 0,
  confirmed: 1,
  preparing: 1,
  shipped: 2,
  delivered: 3,
  cancelled: -1,
  refused: -1,
  returned: -1,
};

export function trackingStepIndex(stage: OrderStage): number {
  return STEP_INDEX[stage];
}

export const FINAL_STAGES: readonly OrderStage[] = ["delivered", "cancelled", "refused", "returned"];

export function stageForStatus(
  eoStatus: string,
  mappings: ReadonlyMap<string, OrderStage>,
): { stage: OrderStage; known: boolean } {
  const stage = mappings.get(eoStatus);
  return stage ? { stage, known: true } : { stage: "new", known: false };
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `${"•".repeat(Math.max(digits.length - 3, 0))}${digits.slice(-3)}`;
}
