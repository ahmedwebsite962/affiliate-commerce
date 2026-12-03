"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  saveAffiliateNotesAction,
  setAffiliateStatusAction,
  toggleAffiliateLinkAction,
  type AdminActionResult,
} from "@/lib/admin/actions/affiliates";
import { fieldClass } from "@/components/ui/input";

type Props = {
  affiliateId: string;
  status: "pending" | "active" | "rejected" | "suspended";
  linkEnabled: boolean;
  notes: string;
  rejectionReason: string | null;
};

export function AffiliateControls({ affiliateId, status, linkEnabled, notes, rejectionReason }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");
  const [noteText, setNoteText] = useState(notes);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (fn: () => Promise<AdminActionResult>, success: string) =>
    start(async () => {
      const res = await fn();
      setMsg(res.ok ? { ok: true, text: res.message ?? success } : { ok: false, text: res.message });
      if (res.ok) router.refresh();
    });

  const setStatus = (next: "active" | "rejected" | "suspended", success: string) =>
    run(() => setAffiliateStatusAction({ affiliateId, status: next, reason }), success);

  return (
    <section aria-label="تحكم الإدارة" className="space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5">
      <div className="flex flex-wrap items-center gap-2">
        {(status === "pending" || status === "rejected" || status === "suspended") && (
          <Button size="sm" disabled={pending} onClick={() => setStatus("active", "اتفعّل المسوّق.")}>
            {status === "suspended" ? "إعادة تفعيل" : "قبول وتفعيل"}
          </Button>
        )}
        {status === "pending" && (
          <Button size="sm" variant="danger" disabled={pending} onClick={() => setStatus("rejected", "اترفض الطلب.")}>
            رفض
          </Button>
        )}
        {status === "active" && (
          <Button size="sm" variant="danger" disabled={pending} onClick={() => setStatus("suspended", "اتوقف المسوّق.")}>
            إيقاف
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => run(() => toggleAffiliateLinkAction({ affiliateId, enabled: !linkEnabled }), "اتغيّرت حالة اللينك.")}
        >
          {linkEnabled ? "إيقاف لينك الإحالة" : "تشغيل لينك الإحالة"}
        </Button>
      </div>
      {(status === "pending" || status === "active") && (
        <div>
          <label htmlFor="status-reason" className="mb-1 block text-xs text-slate-400">سبب الرفض / الإيقاف (بيتشاف للمسوّق)</label>
          <input id="status-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={fieldClass} maxLength={500} />
        </div>
      )}
      {rejectionReason ? <p className="text-xs text-danger">السبب الحالي: {rejectionReason}</p> : null}
      <div>
        <label htmlFor="admin-notes" className="mb-1 block text-xs text-slate-400">ملاحظات الإدارة (مش بتظهر للمسوّق)</label>
        <textarea id="admin-notes" rows={3} value={noteText} onChange={(e) => setNoteText(e.target.value)} className={`${fieldClass} h-auto py-3`} maxLength={2000} />
        <Button size="sm" variant="ghost" className="mt-2" disabled={pending} onClick={() => run(() => saveAffiliateNotesAction({ affiliateId, notes: noteText }), "اتحفظت الملاحظات.")}>
          حفظ الملاحظات
        </Button>
      </div>
      {msg ? (
        <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p>
      ) : null}
    </section>
  );
}
