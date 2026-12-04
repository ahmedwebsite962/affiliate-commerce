import "server-only";
import { db } from "@/lib/db/prisma";
import { linksActive, normalizeRefCode } from "@/lib/domain/attribution";
import type { CommercePlatform } from "@/lib/integrations/platform";
import { getSettings } from "@/lib/settings";
import { importPlatformOrder } from "./import";
import { applyOrderStatus } from "./status";

export type SyncOutcome =
  | { kind: "updated"; changed: boolean }
  | { kind: "imported"; orderId: string }
  | { kind: "ignored"; reason: string };

/**
 * Bring one platform order up to date. Never trusts a webhook body: always re-fetches.
 * - Known order → apply its current status (moves the commission in the same transaction).
 * - Unknown order carrying a referral code (EasyOrders storefront ?ref=CODE) of an affiliate whose
 *   links are active → import it as a link order (store prices, no markup).
 * - Anything else → ignored (direct store orders are not tracked here).
 */
export async function syncPlatformOrder(platform: CommercePlatform, eoOrderId: string): Promise<SyncOutcome> {
  const local = await db().order.findUnique({ where: { eoOrderId }, select: { id: true } });
  const remote = await platform.getOrder(eoOrderId);
  if (local) {
    const r = await applyOrderStatus(local.id, remote.status);
    return { kind: "updated", changed: r.changed };
  }

  const code = normalizeRefCode(remote.referralCode);
  if (!code) return { kind: "ignored", reason: "no_referral" };
  const [settings, affiliate] = await Promise.all([
    getSettings(),
    db().affiliate.findUnique({ where: { code }, select: { id: true, status: true, linkEnabled: true } }),
  ]);
  if (!affiliate) return { kind: "ignored", reason: "unknown_code" };
  if (!linksActive(settings.affiliateLinksEnabled, affiliate.linkEnabled, affiliate.status)) {
    return { kind: "ignored", reason: "links_inactive" };
  }
  const res = await importPlatformOrder(platform, {
    eoOrderId,
    source: "link",
    affiliateId: affiliate.id,
    actorId: null,
    reason: `referral_code=${code}`,
    prefetched: remote,
  });
  if (!res.ok) throw new Error(`import failed: ${res.message}`);
  return { kind: "imported", orderId: res.orderId };
}
