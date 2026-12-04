import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { db } from "@/lib/db/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AffiliateStatus, Role, StaffPermission } from "@/lib/generated/prisma/enums";
import { hasPermission } from "./permissions";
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
  permissions: StaffPermission[];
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
      permissions: true,
      isActive: true,
      affiliate: { select: { id: true, code: true, status: true } },
    },
  });
  // Disabled accounts are treated as signed out everywhere.
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    permissions: user.permissions,
    affiliate: user.affiliate,
  };
});

export type AuthIdentity = { id: string; email: string; suggestedName: string };

/**
 * The verified Supabase auth user, even without a row in our `users` table
 * (a first-time Google sign-in before the profile is completed).
 */
export const getAuthIdentity = cache(async (): Promise<AuthIdentity | null> => {
  await connection();
  if (!supabasePublicConfig()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  const meta: Record<string, unknown> = data.user.user_metadata ?? {};
  const name = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
  return { id: data.user.id, email: data.user.email.toLowerCase(), suggestedName: name.trim() };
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

/** Staff with a specific permission (owners have all). Others go back to the admin home. */
export async function requirePermission(perm: StaffPermission): Promise<SessionUser> {
  const user = await requireStaff();
  if (!hasPermission(user, perm)) redirect("/admin/dashboard?denied=1");
  return user;
}

/** Owner only (money: payouts approval/payment, money settings). */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireStaff();
  if (user.role !== "owner") redirect("/admin/dashboard");
  return user;
}
