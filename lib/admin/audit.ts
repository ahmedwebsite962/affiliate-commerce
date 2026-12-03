import "server-only";
import type { Prisma, PrismaClient } from "@/lib/generated/prisma/client";

type Tx = Pick<PrismaClient, "auditLog">;

export type AuditEntry = {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  reason?: string;
};

/** Append an audit log row. Pass the transaction client when inside a transaction. */
export async function writeAudit(client: Tx, entry: AuditEntry): Promise<void> {
  await client.auditLog.create({ data: entry });
}
