"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { writeAudit } from "@/lib/admin/audit";
import { requirePermission } from "@/lib/auth/session";
import { CATALOG_CACHE_TAG, syncCatalog, type SyncStats } from "@/lib/catalog/sync";
import { db } from "@/lib/db/prisma";
import { commercePlatform } from "@/lib/integrations/easyorders";

export type SyncActionState =
  | { status: "idle" }
  | { status: "succeeded"; stats: SyncStats }
  | { status: "skipped" }
  | { status: "failed"; error: string };

export async function syncNowAction(): Promise<SyncActionState> {
  const user = await requirePermission("products_sync");
  const result = await syncCatalog({
    db: db(),
    platform: commercePlatform(),
    trigger: "admin",
    actorId: user.id,
    detailBudgetMs: 40_000,
  });

  if (result.status === "skipped") return { status: "skipped" };

  await writeAudit(db(), {
    actorId: user.id,
    action: "catalog.sync_now",
    entityType: "sync_run",
    entityId: result.runId,
    after: result.status === "succeeded" ? result.stats : { error: result.error },
  });

  if (result.status === "failed") return { status: "failed", error: "فشلت المزامنة. راجع سجل المزامنة وحاول مرة أخرى." };

  revalidateTag(CATALOG_CACHE_TAG, "max");
  revalidatePath("/admin/products");
  return { status: "succeeded", stats: result.stats };
}
