import type { CommissionStatus, OrderStage } from "@/lib/generated/prisma/enums";

export const AUTO_CANCEL_REASON = "order_closed";

const CLOSED_STAGES: readonly OrderStage[] = ["cancelled", "refused", "returned"];

export type CommissionSnapshot = {
  status: CommissionStatus;
  eligibleAt: Date | null;
  statusReason: string | null;
};

export type CommissionInput = {
  current: CommissionSnapshot;
  stage: OrderStage;
  deliveredAt: Date | null;
  returnWindowDays: number;
  flagged: boolean;
  now: Date;
};

export type CommissionPlan =
  | { change: false }
  | {
      change: true;
      status: CommissionStatus;
      eligibleAt: Date | null;
      ledger: "credit" | "reverse" | null;
      statusReason: string | null;
    };

const DAY_MS = 86_400_000;

export function eligibleAtFor(deliveredAt: Date, returnWindowDays: number): Date {
  return new Date(deliveredAt.getTime() + returnWindowDays * DAY_MS);
}

export function planCommission(input: CommissionInput): CommissionPlan {
  const { current, stage, now } = input;
  const none: CommissionPlan = { change: false };

  if (current.status === "reversed") return none;
  if (current.status === "cancelled" && current.statusReason !== AUTO_CANCEL_REASON) return none;

  if (CLOSED_STAGES.includes(stage)) {
    if (current.status === "approved") {
      return { change: true, status: "reversed", eligibleAt: current.eligibleAt, ledger: "reverse", statusReason: AUTO_CANCEL_REASON };
    }
    if (current.status === "cancelled") return none;
    return { change: true, status: "cancelled", eligibleAt: null, ledger: null, statusReason: AUTO_CANCEL_REASON };
  }

  if (current.status === "approved") return none;

  if (stage === "delivered") {
    const eligibleAt = eligibleAtFor(input.deliveredAt ?? now, input.returnWindowDays);
    if (!input.flagged && eligibleAt.getTime() <= now.getTime()) {
      return { change: true, status: "approved", eligibleAt, ledger: "credit", statusReason: null };
    }
    if (current.status === "holding" && current.eligibleAt?.getTime() === eligibleAt.getTime()) return none;
    return { change: true, status: "holding", eligibleAt, ledger: null, statusReason: input.flagged ? "fraud_review" : null };
  }

  if (current.status === "pending") return none;
  return { change: true, status: "pending", eligibleAt: null, ledger: null, statusReason: null };
}

export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = {
  pending: "معلّقة (الطلب لسه ما اتسلّمش)",
  holding: "تحت المراجعة",
  approved: "متاحة للسحب",
  cancelled: "ملغية",
  reversed: "اتخصمت (مرتجع)",
};
