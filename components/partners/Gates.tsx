import type { ReactNode } from "react";
import { requireActiveAffiliate, requireStaff } from "@/lib/auth/session";
import { AdminNav } from "@/components/admin/AdminNav";
import { AffiliateNav } from "./AffiliateNav";

/*
 * Route gates. They render children only after the role check passes.
 * Must be placed inside <Suspense> (they read cookies). They protect PAGES only:
 * every Server Action and Route Handler must re-check with lib/auth/session.
 */
export async function AffiliateGate({ children }: { children: ReactNode }) {
  const user = await requireActiveAffiliate();
  return (
    <>
      <AffiliateNav name={user.fullName} code={user.affiliate.code} />
      {children}
    </>
  );
}

export async function StaffGate({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  return (
    <>
      <AdminNav user={user} />
      {children}
    </>
  );
}
