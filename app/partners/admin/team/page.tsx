import type { Metadata } from "next";
import { Suspense } from "react";
import { TeamManager, type TeamMember } from "@/components/admin/TeamManager";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";

export const metadata: Metadata = { title: "الفريق والصلاحيات" };

async function Team() {
  const me = await requireOwner();
  const rows = await db().user.findMany({
    where: { role: { in: ["owner", "staff"] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, fullName: true, email: true, role: true, permissions: true, isActive: true },
  });
  const members: TeamMember[] = rows.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    email: r.email,
    role: r.role === "owner" ? "owner" : "staff",
    permissions: r.permissions,
    isActive: r.isActive,
    isSelf: r.id === me.id,
  }));
  return <TeamManager members={members} />;
}

export default function TeamPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">الفريق والصلاحيات</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">ضيف حد يشتغل معاك واختار هو يقدر يعمل إيه بالظبط. كل تغيير بيتسجل.</p>
      <Suspense fallback={<PanelSkeleton />}>
        <Team />
      </Suspense>
    </main>
  );
}
