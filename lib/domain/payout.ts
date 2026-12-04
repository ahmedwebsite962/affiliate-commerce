import type { PayoutMethodType, PayoutStatus } from "@/lib/generated/prisma/enums";

export const PAYOUT_METHOD_LABEL: Record<PayoutMethodType, string> = {
  vodafone_cash: "محفظة إلكترونية (فودافون كاش وغيرها)",
  instapay: "إنستاباي",
  bank_account: "حساب بنكي",
};

export const PAYOUT_STATUS_LABEL: Record<PayoutStatus, string> = {
  requested: "مستني المراجعة",
  under_review: "قيد المراجعة",
  paid: "اتحوّل",
  rejected: "مرفوض",
};

export const OPEN_PAYOUT_STATUSES: readonly PayoutStatus[] = ["requested", "under_review"];

/** Allowed owner moves on a payout request. */
const TRANSITIONS: Record<PayoutStatus, readonly PayoutStatus[]> = {
  requested: ["under_review", "paid", "rejected"],
  under_review: ["paid", "rejected"],
  paid: [],
  rejected: [],
};

export function canMovePayout(from: PayoutStatus, to: PayoutStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export type PayoutCheck =
  | { ok: true }
  | { ok: false; code: "below_min" | "above_balance" | "invalid_amount" };

/** Validate a payout amount (piasters) against the wallet balance and the minimum. */
export function checkPayoutAmount(amount: number, balance: number, minPayout: number): PayoutCheck {
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, code: "invalid_amount" };
  if (amount < minPayout) return { ok: false, code: "below_min" };
  if (amount > balance) return { ok: false, code: "above_balance" };
  return { ok: true };
}

/** Last 4 characters only, for lists ("•••• 1234"). */
export function maskAccount(accountNumber: string): string {
  const t = accountNumber.replace(/\s/g, "");
  return t.length <= 4 ? t : `•••• ${t.slice(-4)}`;
}
