import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { BLOG_CACHE_TAG } from "@/lib/blog/queries";
import { CATALOG_CACHE_TAG, syncCatalog } from "@/lib/catalog/sync";
import { isAuthorizedCron } from "@/lib/cron";
import { db } from "@/lib/db/prisma";
import { commercePlatform } from "@/lib/integrations/easyorders";

// Detail phase gets 180s; worst case one rate-limit wait (≤65s) more → stays under 300s.
export const maxDuration = 300;

export async function GET(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await syncCatalog({
    db: db(),
    platform: commercePlatform(),
    trigger: "cron",
    detailBudgetMs: 180_000,
  });
  if (result.status === "succeeded") revalidateTag(CATALOG_CACHE_TAG, "max");
  // Blog articles have no webhook: refresh them with every catalog cron run.
  revalidateTag(BLOG_CACHE_TAG, "max");
  return NextResponse.json(result, { status: result.status === "failed" ? 500 : 200 });
}
