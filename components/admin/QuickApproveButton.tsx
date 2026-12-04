"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { setAffiliateStatusAction } from "@/lib/admin/actions/affiliates";

/** One-click approval from the affiliates list (pending rows). */
export function QuickApproveButton({ affiliateId, name }: { affiliateId: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        aria-label={`قبول وتفعيل ${name}`}
        onClick={() =>
          start(async () => {
            const res = await setAffiliateStatusAction({ affiliateId, status: "active" });
            if (res.ok) router.refresh();
            else setError(res.message);
          })
        }
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-success/90 px-3 text-xs font-bold text-ink hover:bg-success disabled:opacity-60"
      >
        {pending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <Check aria-hidden="true" className="h-3.5 w-3.5" />}
        قبول
      </button>
      {error ? <span role="alert" className="text-[11px] text-danger">{error}</span> : null}
    </span>
  );
}
