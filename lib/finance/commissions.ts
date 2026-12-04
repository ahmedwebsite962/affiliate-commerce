import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/db/prisma";
import { planCommission } from "@/lib/domain/commission";

export type Tx = Prisma.TransactionClient;

/**
 * Create the order's commission if it is attributed and earns something, then move it to the
 * state its order stage implies. Call inside the same transaction that creates/updates the order.
 * Idempotent: safe to call on every status change, webhook replay or reconcile run.
 */
export async function syncOrderCommission(tx: Tx, orderId: string, now = new Date()): Promise<void> {
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: {
      id: true, affiliateId: true, stage: true, deliveredAt: true, fraudFlags: true,
      commission: { select: { id: true, status: true, eligibleAt: true, statusReason: true, amount: true, affiliateId: true } },
      items: { select: { commissionAmount: true, markupAmount: true } },
    },
  });
  if (!order.affiliateId) return;

  let commission = order.commission;
  if (!commission) {
    const commissionAmount = order.items.reduce((s, i) => s + i.commissionAmount, 0);
    const markupAmount = order.items.reduce((s, i) => s + i.markupAmount, 0);
    const amount = commissionAmount + markupAmount;
    if (amount <= 0) return; // nothing to earn (no rate, no markup)
    commission = await tx.commission.create({
      data: { orderId: order.id, affiliateId: order.affiliateId, commissionAmount, markupAmount, amount },
      select: { id: true, status: true, eligibleAt: true, statusReason: true, amount: true, affiliateId: true },
    });
  }

  const settings = await tx.settings.findUniqueOrThrow({ where: { id: 1 }, select: { returnWindowDays: true } });
  const plan = planCommission({
    current: commission,
    stage: order.stage,
    deliveredAt: order.deliveredAt,
    returnWindowDays: settings.returnWindowDays,
    flagged: order.fraudFlags.length > 0,
    now,
  });
  if (!plan.change) return;

  await tx.commission.update({
    where: { id: commission.id },
    data: {
      status: plan.status,
      eligibleAt: plan.eligibleAt,
      statusReason: plan.statusReason,
      ...(plan.status === "approved" ? { approvedAt: now, approvedById: null } : {}),
      ...(plan.status === "cancelled" ? { cancelledAt: now } : {}),
      ...(plan.status === "reversed" ? { reversedAt: now } : {}),
    },
  });
  if (plan.ledger === "credit") {
    await tx.ledgerEntry.create({
      data: { affiliateId: commission.affiliateId, type: "commission_approved", amount: commission.amount, commissionId: commission.id },
    });
  } else if (plan.ledger === "reverse") {
    await tx.ledgerEntry.create({
      data: { affiliateId: commission.affiliateId, type: "commission_reversed", amount: -commission.amount, commissionId: commission.id },
    });
  }
}

/** Owner approves a holding commission (fraud review / before the window ends). */
export async function approveCommissionManually(tx: Tx, commissionId: string, actorId: string, now = new Date()) {
  const c = await tx.commission.findUniqueOrThrow({
    where: { id: commissionId },
    select: { id: true, status: true, amount: true, affiliateId: true, order: { select: { stage: true } } },
  });
  if (c.status !== "holding" || c.order.stage !== "delivered") return { ok: false as const, message: "العمولة دي مش في حالة مراجعة لطلب متسلّم." };
  await tx.commission.update({
    where: { id: c.id },
    data: { status: "approved", approvedAt: now, approvedById: actorId, statusReason: "manual_approve" },
  });
  await tx.ledgerEntry.create({
    data: { affiliateId: c.affiliateId, type: "commission_approved", amount: c.amount, commissionId: c.id, createdById: actorId },
  });
  return { ok: true as const, before: c.status };
}

/** Owner cancels a pending/holding commission (never credited → no ledger), or reverses an approved one. */
export async function cancelCommissionManually(tx: Tx, commissionId: string, actorId: string, reason: string, now = new Date()) {
  const c = await tx.commission.findUniqueOrThrow({
    where: { id: commissionId },
    select: { id: true, status: true, amount: true, affiliateId: true },
  });
  if (c.status === "pending" || c.status === "holding") {
    await tx.commission.update({ where: { id: c.id }, data: { status: "cancelled", cancelledAt: now, statusReason: reason } });
    return { ok: true as const, before: c.status, after: "cancelled" as const };
  }
  if (c.status === "approved") {
    await tx.commission.update({ where: { id: c.id }, data: { status: "reversed", reversedAt: now, statusReason: reason } });
    await tx.ledgerEntry.create({
      data: { affiliateId: c.affiliateId, type: "commission_reversed", amount: -c.amount, commissionId: c.id, reason, createdById: actorId },
    });
    return { ok: true as const, before: c.status, after: "reversed" as const };
  }
  return { ok: false as const, message: "العمولة دي ملغية بالفعل." };
}

/** Holding commissions whose window ended, on orders without fraud flags → approve (cron). */
export async function releaseEligibleCommissions(now = new Date()): Promise<number> {
  const due = await db().commission.findMany({
    where: { status: "holding", eligibleAt: { lte: now }, order: { fraudFlags: { isEmpty: true }, stage: "delivered" } },
    select: { orderId: true },
    take: 500,
  });
  for (const c of due) await db().$transaction((tx) => syncOrderCommission(tx, c.orderId, now));
  return due.length;
}
