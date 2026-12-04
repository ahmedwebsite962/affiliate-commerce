import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { db } from "@/lib/db/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AffiliateStatus, Role } from "@/lib/generated/prisma/enums";
import { isStaffRole } from "./roles";

export type SessionAffiliate = {
  id: string;
  code: string;
  status: AffiliateStatus;
};

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  affiliate: SessionAffiliate | null;
};

/**
 * Data Access Layer entry point. Reads the Supabase session (verified with the
 * auth server via getUser, never trusting the cookie alone) and loads our user row.
 * Memoized per request. Must be called inside a <Suspense> boundary (reads cookies).
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Auth is always verified at request time: never prerendered or runtime-prefetched
  // (the Supabase client reads the clock while validating the session).
  await connection();
  if (!supabasePublicConfig()) return null; // auth not configured yet → treated as signed out
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const user = await db().user.findUnique({
    where: { id: data.user.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      affiliate: { select: { id: true, code: true, status: true } },
    },
  });
  return user;
});

/** Any signed-in partners user, else → /login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** An ACTIVE affiliate. Staff go to admin; pending/rejected/suspended → /pending-approval. */
export async function requireActiveAffiliate(): Promise<SessionUser & { affiliate: SessionAffiliate }> {
  const user = await requireUser();
  if (isStaffRole(user.role)) redirect("/admin/dashboard");
  if (!user.affiliate || user.affiliate.status !== "active") redirect("/pending-approval");
  return { ...user, affiliate: user.affiliate };
}

/** Owner or staff. */
export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isStaffRole(user.role)) redirect("/dashboard");
  return user;
}

/** Owner only (money: payouts approval/payment, money settings). */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireStaff();
  if (user.role !== "owner") redirect("/admin/dashboard");
  return user;
}
