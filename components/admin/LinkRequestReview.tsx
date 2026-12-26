"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Link2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { decideLinkRequestAction } from "@/lib/admin/actions/affiliates";
import type { LinkRequestView } from "@/lib/affiliates/link-requests";
import { LINK_REQUEST_REPLY_MAX } from "@/lib/validation/link-requests";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });

const STATUS: Record<LinkRequestView["status"], { label: string; cls: string }> = {
  pending: { label: "مستني رد", cls: "bg-azure/15 text-azure" },
  approved: { label: "اتفعّل", cls: "bg-success/15 text-success" },
  rejected: { label: "اترفض", cls: "bg-danger/15 text-danger" },
};

/** Admin: the affiliate's referral-link activation requests, with approve / reject-with-reply on the open one. */
export function LinkRequestReview({ requests, canManage }: { requests: LinkRequestView[]; canManage: boolean }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const open = requests.find((r) => r.status === "pending") ?? null;
  const history = requests.filter((r) => r !== open);

  const decide = (decision: "approve" | "reject") =>
    open &&
    start(async () => {
      const res = await decideLinkRequestAction({ requestId: open.id, decision, reply }).catch(() => null);
      if (!res) return setMsg({ ok: false, text: "حصلت مشكلة في الاتصال." });
      setMsg(res.ok ? { ok: true, text: res.message ?? "تم." } : { ok: false, text: res.message });
      if (res.ok) {
        setReply("");
        router.refresh();
      }
    });

  return (
    <section id="link-requests" aria-labelledby="link-requests-title" className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
      <h2 id="link-requests-title" className="flex items-center gap-2 text-base font-extrabold text-white">
        <Link2 aria-hidden="true" className="h-5 w-5 text-gold" /> طلبات تفعيل لينك الإحالة
      </h2>

      {open ? (
        <div className="space-y-3 rounded-xl border border-azure/40 bg-azure/[0.05] p-4">
          <p className="text-xs text-slate-400">طلب جديد • {dateFmt.format(new Date(open.createdAt))}</p>
          <p className="whitespace-pre-line text-sm text-slate-100">{open.message}</p>
          {canManage ? (
            <>
              <div>
                <label htmlFor="link-reply" className="mb-1 block text-xs text-slate-400">
                  ردّك للمسوّق (إجباري لو هترفض، وبيظهرله في صفحته)
                </label>
                <textarea
                  id="link-reply"
                  rows={3}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  maxLength={LINK_REQUEST_REPLY_MAX}
                  placeholder="مثلاً: محتاجين نشوف صفحتك الأول، ابعت لينك الصفحة في طلب جديد."
                  className={cn(fieldClass, "h-auto py-3")}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={pending} onClick={() => decide("approve")}>
                  <Check aria-hidden="true" /> تفعيل اللينك
                </Button>
                <Button size="sm" variant="danger" disabled={pending || reply.trim().length < 3} onClick={() => decide("reject")}>
                  <X aria-hidden="true" /> رفض وإرسال الرد
                </Button>
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-slate-400">مفيش طلب مفتوح دلوقتي.</p>
      )}

      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}

      {history.length ? (
        <ul className="space-y-2">
          {history.map((r) => (
            <li key={r.id} className="rounded-xl border border-white/[0.06] p-3 text-sm">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className={cn("rounded-full px-2 py-0.5 font-bold", STATUS[r.status].cls)}>{STATUS[r.status].label}</span>
                <span>{dateFmt.format(new Date(r.createdAt))}</span>
              </div>
              <p className="text-slate-300">{r.message}</p>
              {r.adminReply ? <p className="mt-1 text-xs text-slate-400">الرد: {r.adminReply}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
