import "server-only";
import { db } from "@/lib/db/prisma";
import { linkAccessState, type LinkAccessState } from "@/lib/domain/attribution";
import type { LinkRequestStatus } from "@/lib/generated/prisma/enums";
import { getSettings } from "@/lib/settings";

export type LinkRequestView = {
  id: string;
  message: string;
  status: LinkRequestStatus;
  adminReply: string | null;
  createdAt: Date;
  decidedAt: Date | null;
};

export type LinkAccess = {
  state: LinkAccessState;
  latest: LinkRequestView | null;
  /** The admin approved the latest request in the last two weeks (show a "your link is on" note). */
  recentlyApproved: boolean;
};

const RECENT_APPROVAL_MS = 14 * 86_400_000;

const REQUEST_SELECT = { id: true, message: true, status: true, adminReply: true, createdAt: true, decidedAt: true } as const;

/** The affiliate's referral-link state plus their latest activation request (with the admin's reply). */
export async function getLinkAccess(affiliateId: string): Promise<LinkAccess> {
  const [settings, affiliate, latest] = await Promise.all([
    getSettings(),
    db().affiliate.findUniqueOrThrow({ where: { id: affiliateId }, select: { linkEnabled: true, status: true } }),
    db().linkRequest.findFirst({ where: { affiliateId }, orderBy: { createdAt: "desc" }, select: REQUEST_SELECT }),
  ]);
  const recentlyApproved =
    latest?.status === "approved" && latest.decidedAt !== null && Date.now() - latest.decidedAt.getTime() < RECENT_APPROVAL_MS;
  return { state: linkAccessState(settings.affiliateLinksEnabled, affiliate.linkEnabled, affiliate.status), latest, recentlyApproved };
}

/** Admin view: an affiliate's request history, newest first. */
export async function getLinkRequestHistory(affiliateId: string, take = 10): Promise<LinkRequestView[]> {
  return db().linkRequest.findMany({ where: { affiliateId }, orderBy: { createdAt: "desc" }, take, select: REQUEST_SELECT });
}
