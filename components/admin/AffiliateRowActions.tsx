"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, Check, Loader2, RotateCcw, X } from "lucide-react";
import { setAffiliateStatusAction } from "@/lib/admin/actions/affiliates";
import type { AffiliateStatus } from "@/lib/generated/prisma/enums";
import { cn } from "@/lib/utils";

type Next = "active" | "rejected" | "suspended";

const btn = "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold disabled:opacity-60";

/** Status actions for one row of the affiliates list. Reject/suspend ask for a reason (shown to the affiliate). */
export function AffiliateRowActions({ affiliateId, name, status }: { affiliateId: string; name: string; status: AffiliateStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState<Exclude<Next, "active"> | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = (next: Next, why = "") =>
    start(async () => {
      setError(null);
      const res = await setAffiliateStatusAction({ affiliateId, status: next, reason: why });
      if (res.ok) {
        setAsking(null);
        setReason("");
        router.refresh();
      } else setError(res.message);
    });

  if (asking) {
    const label = asking === "suspended" ? "إيقاف" : "رفض";
    return (
      <form
        className="flex flex-wrap items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          run(asking, reason);
        }}
      >
        <label htmlFor={`reason-${affiliateId}`} className="sr-only">سبب {label} {name}</label>
        <input
          id={`reason-${affiliateId}`}
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={`سبب ال${label} (بيظهر للمسوّق)`}
          maxLength={500}
          className="h-8 w-48 rounded-lg border border-white/15 bg-ink px-2 text-xs text-white focus:border-azure focus:outline-none"
        />
        <button type="submit" disabled={pending || reason.trim().length < 3} className={cn(btn, "bg-danger/90 text-white hover:bg-danger")}>
          {pending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : null}
          تأكيد ال{label}
        </button>
        <button type="button" onClick={() => setAsking(null)} aria-label="رجوع" className={cn(btn, "px-2 text-slate-400 hover:text-white")}>
          <X className="h-3.5 w-3.5" />
        </button>
        {error ? <span role="alert" className="w-full text-[11px] text-danger">{error}</span> : null}
      </form>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {status === "pending" || status === "rejected" ? (
        <button type="button" disabled={pending} onClick={() => run("active")} aria-label={`قبول وتفعيل ${name}`} className={cn(btn, "bg-success/90 text-ink hover:bg-success")}>
          {pending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <Check aria-hidden="true" className="h-3.5 w-3.5" />}
          قبول
        </button>
      ) : null}
      {status === "pending" ? (
        <button type="button" disabled={pending} onClick={() => setAsking("rejected")} aria-label={`رفض ${name}`} className={cn(btn, "border border-danger/40 text-danger hover:bg-danger/10")}>
          <X aria-hidden="true" className="h-3.5 w-3.5" /> رفض
        </button>
      ) : null}
      {status === "active" ? (
        <button type="button" disabled={pending} onClick={() => setAsking("suspended")} aria-label={`إيقاف ${name}`} className={cn(btn, "border border-danger/40 text-danger hover:bg-danger/10")}>
          <Ban aria-hidden="true" className="h-3.5 w-3.5" /> إيقاف
        </button>
      ) : null}
      {status === "suspended" ? (
        <button type="button" disabled={pending} onClick={() => run("active")} aria-label={`إعادة تفعيل ${name}`} className={cn(btn, "bg-success/90 text-ink hover:bg-success")}>
          {pending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />}
          إعادة تفعيل
        </button>
      ) : null}
      {error ? <span role="alert" className="text-[11px] text-danger">{error}</span> : null}
    </span>
  );
}
