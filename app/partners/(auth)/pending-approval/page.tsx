import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Clock, ShieldAlert, XCircle } from "lucide-react";
import { AuthCard } from "@/components/partners/PartnersShell";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/roles";
import { db } from "@/lib/db/prisma";

export const metadata: Metadata = { title: "حسابك قيد المراجعة" };

const COPY = {
  pending: { icon: Clock, title: "حسابك قيد المراجعة", body: "استلمنا طلبك وهيتراجع من الإدارة قريب. هنبلغك أول ما يتفعّل." },
  rejected: { icon: XCircle, title: "تم رفض طلب الانضمام", body: "للأسف طلبك مااتقبلش. لو عندك استفسار تواصل مع الإدارة." },
  suspended: { icon: ShieldAlert, title: "الحساب موقوف مؤقتاً", body: "حسابك متوقف حالياً. تواصل مع الإدارة لمعرفة التفاصيل." },
} as const;

async function StatusCard() {
  const user = await requireUser();
  const status = user.affiliate?.status ?? "pending";
  if (status === "active" || user.role !== "affiliate") redirect(homePathFor(user.role, status));
  const { icon: Icon, title, body } = COPY[status];
  const reason =
    status !== "pending" && user.affiliate
      ? (await db().affiliate.findUnique({ where: { id: user.affiliate.id }, select: { rejectionReason: true } }))?.rejectionReason
      : null;
  return (
    <AuthCard title={title}>
      <div className="space-y-5 text-center">
        <Icon aria-hidden="true" className="mx-auto h-12 w-12 text-gold" />
        <p className="text-sm leading-relaxed text-slate-300">{body}</p>
        {reason ? (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">السبب: {reason}</p>
        ) : null}
        {user.affiliate ? (
          <p className="text-xs text-slate-500">
            كود المسوّق: <span dir="ltr" className="font-bold text-gold">{user.affiliate.code}</span>
          </p>
        ) : null}
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" className="w-full">تسجيل الخروج</Button>
        </form>
      </div>
    </AuthCard>
  );
}

export default function PendingApprovalPage() {
  return (
    <Suspense fallback={<AuthCard title="جاري التحميل…"><div className="h-24" /></AuthCard>}>
      <StatusCard />
    </Suspense>
  );
}
