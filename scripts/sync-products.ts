/**
 * Full catalog sync from the command line (no time budget).
 * Use it for the first import (~6 min for 233 products at 40 req/min); cron keeps it fresh after.
 *   npm run sync:products
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

async function main(): Promise<void> {
  const { db } = await import("../lib/db/prisma");
  const { commercePlatform } = await import("../lib/integrations/easyorders");
  const { syncCatalog } = await import("../lib/catalog/sync");

  const started = Date.now();
  const result = await syncCatalog({
    db: db(),
    platform: commercePlatform(),
    trigger: "cli",
    detailBudgetMs: Number(process.env.SYNC_BUDGET_MS ?? 60 * 60_000),
  });
  console.log(JSON.stringify(result, null, 2));
  console.log(`done in ${Math.round((Date.now() - started) / 1000)}s`);
  await db().$disconnect();
  if (result.status === "failed") process.exitCode = 1;
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
