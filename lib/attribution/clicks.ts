import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/db/prisma";
import { linksActive, productSlugFromPath } from "@/lib/domain/attribution";
import { serverEnv } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import type { Attribution } from "@/lib/checkout/place-order";

const DEDUPE_WINDOW_MS = 30 * 60_000;
const MAX_CLICKS_PER_IP_PER_HOUR = 60;

export function hashIp(ip: string): string {
  const env = serverEnv();
  const salt = env.IP_HASH_SALT || env.CRON_SECRET || "mp-ip-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export type ClickInput = {
  code: string;
  path: string;
  visitorId: string;
  ip: string;
  userAgent: string | null;
  referer: string | null;
};

/**
 * Record an affiliate click. Returns the click id to store in the ref cookie, or null when the link
 * must not attribute (unknown code, inactive affiliate, links switched off, IP flooding).
 * Repeat clicks (same IP + affiliate + product within 30 min) reuse the existing click.
 */
export async function recordClick(input: ClickInput): Promise<{ clickId: string; cookieDays: number } | null> {
  const [settings, affiliate] = await Promise.all([
    getSettings(),
    db().affiliate.findUnique({ where: { code: input.code }, select: { id: true, status: true, linkEnabled: true } }),
  ]);
  if (!affiliate || !linksActive(settings.affiliateLinksEnabled, affiliate.linkEnabled, affiliate.status)) return null;

  const slug = productSlugFromPath(input.path);
  const product = slug ? await db().product.findUnique({ where: { slug }, select: { id: true } }) : null;
  const ipHash = hashIp(input.ip);
  const now = Date.now();

  const recent = await db().click.findFirst({
    where: {
      ipHash,
      affiliateId: affiliate.id,
      productId: product?.id ?? null,
      createdAt: { gte: new Date(now - DEDUPE_WINDOW_MS) },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (recent) return { clickId: recent.id, cookieDays: settings.refCookieDays };

  const lastHour = await db().click.count({ where: { ipHash, createdAt: { gte: new Date(now - 3_600_000) } } });
  if (lastHour >= MAX_CLICKS_PER_IP_PER_HOUR) return null;

  const click = await db().click.create({
    data: {
      affiliateId: affiliate.id,
      productId: product?.id ?? null,
      visitorId: input.visitorId,
      ipHash,
      userAgent: input.userAgent?.slice(0, 300) ?? null,
      referer: input.referer?.slice(0, 500) ?? null,
    },
    select: { id: true },
  });
  return { clickId: click.id, cookieDays: settings.refCookieDays };
}

/**
 * Resolve the ref cookie at checkout (last click wins: the cookie always holds the latest click).
 * Re-checks every rule at order time: click age, affiliate status and both link switches.
 */
export async function resolveAttribution(
  clickId: string | null | undefined,
): Promise<(NonNullable<Attribution> & { affiliatePhone: string }) | null> {
  if (!clickId || !/^[0-9a-f-]{36}$/i.test(clickId)) return null;
  const [settings, click] = await Promise.all([
    getSettings(),
    db().click.findUnique({
      where: { id: clickId },
      select: { id: true, createdAt: true, affiliate: { select: { id: true, status: true, linkEnabled: true, phone: true } } },
    }),
  ]);
  if (!click) return null;
  if (Date.now() - click.createdAt.getTime() > settings.refCookieDays * 86_400_000) return null;
  const a = click.affiliate;
  if (!linksActive(settings.affiliateLinksEnabled, a.linkEnabled, a.status)) return null;
  return { source: "link", affiliateId: a.id, clickId: click.id, affiliatePhone: a.phone };
}
