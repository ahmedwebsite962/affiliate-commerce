import "server-only";
import { db } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { checkPayoutAmount, OPEN_PAYOUT_STATUSES } from "@/lib/domain/payout";
import type { Tx } from "./commissions";

/** Wallet balance = SUM(ledger_entries.amount). There is no balance column, ever. */
export async function ledgerBalance(client: Pick<Tx, "ledgerEntry">, affiliateId: string): Promise<number> {
  const agg = await client.ledgerEntry.aggregate({ where: { affiliateId }, _sum: { amount: true } });
  return agg._sum.amount ?? 0;
}

export type WalletSummary = {
  /** Withdrawable now (ledger sum; open payout holds already subtracted). */
  balance: number;
  /** Orders not delivered yet (pending) + delivered under review (holding). */
  pending: number;
  holding: number;
  /** Money in an open payout request. */
  inPayout: number;
  /** Total actually transferred. */
  paidOut: number;
};

export async function walletSummary(affiliateId: string): Promise<WalletSummary> {
  const [balance, byStatus, open, paid] = await Promise.all([
    ledgerBalance(db(), affiliateId),
    db().commission.groupBy({
      by: ["status"],
      where: { affiliateId, status: { in: ["pending", "holding"] } },
      _sum: { amount: true },
    }),
    db().payoutRequest.aggregate({ where: { affiliateId, status: { in: [...OPEN_PAYOUT_STATUSES] } }, _sum: { amount: true } }),
    db().payoutRequest.aggregate({ where: { affiliateId, status: "paid" }, _sum: { amount: true } }),
  ]);
  const sumOf = (s: "pending" | "holding") => byStatus.find((r) => r.status === s)?._sum.amount ?? 0;
  return {
    balance,
    pending: sumOf("pending"),
    holding: sumOf("holding"),
    inPayout: open._sum.amount ?? 0,
    paidOut: paid._sum.amount ?? 0,
  };
}

export type PayoutRequestResult = { ok: true; id: string } | { ok: false; message: string };

/**
 * Balance check + request + payout_hold in ONE serializable transaction, retried on
 * serialization conflicts. The partial unique index allows one open request per affiliate.
 */
export async function requestPayout(input: {
  affiliateId: string;
  amount: number;
  payoutMethodId: string;
}): Promise<PayoutRequestResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db().$transaction(
        async (tx) => {
          const [settings, method, open, balance] = await Promise.all([
            tx.settings.findUniqueOrThrow({ where: { id: 1 }, select: { minPayout: true } }),
            tx.payoutMethod.findFirst({
              where: { id: input.payoutMethodId, affiliateId: input.affiliateId },
              select: { type: true, accountName: true, accountNumber: true, bankName: true },
            }),
            tx.payoutRequest.count({ where: { affiliateId: input.affiliateId, status: { in: [...OPEN_PAYOUT_STATUSES] } } }),
            ledgerBalance(tx, input.affiliateId),
          ]);
          if (!method) return { ok: false, message: "اختار وسيلة استلام من وسائلك." } as const;
          if (open > 0) return { ok: false, message: "عندك طلب سحب مفتوح بالفعل. استنى لما يتراجع." } as const;
          const check = checkPayoutAmount(input.amount, balance, settings.minPayout);
          if (!check.ok) {
            const message =
              check.code === "below_min" ? "المبلغ أقل من الحد الأدنى للسحب."
              : check.code === "above_balance" ? "المبلغ أكبر من رصيدك المتاح."
              : "مبلغ غير صحيح.";
            return { ok: false, message } as const;
          }
          const req = await tx.payoutRequest.create({
            data: {
              affiliateId: input.affiliateId,
              amount: input.amount,
              method: method.type,
              methodSnapshot: { accountName: method.accountName, accountNumber: method.accountNumber, bankName: method.bankName },
            },
            select: { id: true },
          });
          await tx.ledgerEntry.create({
            data: { affiliateId: input.affiliateId, type: "payout_hold", amount: -input.amount, payoutRequestId: req.id },
          });
          return { ok: true, id: req.id } as const;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === "P2034") continue; // serialization conflict → retry
        if (e.code === "P2002") return { ok: false, message: "عندك طلب سحب مفتوح بالفعل. استنى لما يتراجع." };
      }
      throw e;
    }
  }
  return { ok: false, message: "النظام مشغول، حاول تاني بعد لحظة." };
}
