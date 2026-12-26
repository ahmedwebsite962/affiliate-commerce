"use client";

import { createContext, useContext, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Link2Off, Loader2, Lock, MessageSquareReply, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { requestLinkActivationAction } from "@/lib/affiliates/link-request-actions";
import type { LinkAccess } from "@/lib/affiliates/link-requests";
import { LINK_REQUEST_MESSAGE_MAX } from "@/lib/validation/link-requests";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

type Ctx = LinkAccess & { openRequest: () => void; pending: boolean };

const LinkAccessContext = createContext<Ctx | null>(null);

export function useLinkAccess(): Ctx | null {
  return useContext(LinkAccessContext);
}

/** Holds the affiliate's link state and the "request activation" dialog shared by the panel and product cards. */
export function LinkAccessProvider({ access, children }: { access: LinkAccess; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, start] = useTransition();
  const pending = access.latest?.status === "pending";

  const openRequest = () => {
    if (access.state !== "locked" || pending) return;
    setError(null);
    dialogRef.current?.showModal();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await requestLinkActivationAction({ message }).catch(() => null);
      if (!res) return setError("حصلت مشكلة في الاتصال. حاول تاني.");
      if (!res.ok) return setError(res.message);
      setMessage("");
      dialogRef.current?.close();
      router.refresh();
    });
  };

  return (
    <LinkAccessContext.Provider value={{ ...access, openRequest, pending }}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="link-request-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-gold/30 bg-surface-2 p-0 text-slate-200 shadow-card backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={submit} className="space-y-4 p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="link-request-title" className="text-lg font-extrabold text-white">طلب تفعيل لينك الإحالة</h2>
              <p className="text-xs text-slate-400">طلبك هيوصل لإدارة الموقع، والرد هيظهرلك هنا في صفحتك.</p>
            </div>
          </div>
          <div>
            <label htmlFor="link-request-message" className="mb-1 block text-sm font-semibold text-slate-200">
              اكتب طلبك للإدارة
            </label>
            <textarea
              id="link-request-message"
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={LINK_REQUEST_MESSAGE_MAX}
              placeholder="مثلاً: هسوّق على صفحتي في فيسبوك وعندي حوالي ٥ آلاف متابع، وعايز أنشر لينكات المنتجات."
              className={cn(fieldClass, "h-auto py-3")}
            />
            <p className="mt-1 text-end text-[11px] text-slate-500">
              {new Intl.NumberFormat("ar-EG").format(message.length)} / {new Intl.NumberFormat("ar-EG").format(LINK_REQUEST_MESSAGE_MAX)}
            </p>
          </div>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" disabled={sending} onClick={() => dialogRef.current?.close()}>
              إلغاء
            </Button>
            <Button type="submit" disabled={sending || message.trim().length < 5}>
              {sending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Send aria-hidden="true" />}
              إرسال الطلب
            </Button>
          </div>
        </form>
      </dialog>
    </LinkAccessContext.Provider>
  );
}

/** Status card: locked / waiting / admin reply / approved. */
export function LinkAccessPanel() {
  const ctx = useLinkAccess();
  if (!ctx) return null;
  const { state, latest, recentlyApproved, openRequest, pending } = ctx;

  if (state === "off") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-slate-300">
        <Link2Off aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <p>روابط الإحالة متوقفة حالياً، تقدر تبيع بطلبات واتساب.</p>
      </div>
    );
  }

  if (state === "active") {
    if (!recentlyApproved || !latest) return null;
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-success/40 bg-success/[0.07] p-4 text-sm">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-success" />
        <div className="space-y-1">
          <p className="font-bold text-success">الإدارة فعّلت لينك الإحالة بتاعك. تقدر تنسخ اللينكات دلوقتي.</p>
          {latest.adminReply ? <p className="text-slate-300">رد الإدارة: {latest.adminReply}</p> : null}
        </div>
      </div>
    );
  }

  // locked
  if (pending && latest) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-azure/40 bg-azure/[0.06] p-4 text-sm">
        <Clock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-azure" />
        <div className="space-y-1">
          <p className="font-bold text-azure">طلب تفعيل اللينك وصل للإدارة وهو قيد المراجعة.</p>
          <p className="text-xs text-slate-400">اتبعت يوم {dateFmt.format(new Date(latest.createdAt))}</p>
          <p className="text-slate-300">طلبك: {latest.message}</p>
        </div>
      </div>
    );
  }

  const rejected = latest?.status === "rejected" ? latest : null;
  return (
    <div className="space-y-3 rounded-2xl border border-gold/30 bg-gold/[0.05] p-4 text-sm">
      <div className="flex flex-wrap items-start gap-3">
        <Lock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-bold text-white">لينك الإحالة بتاعك جاهز بس لسه مش متفعّل.</p>
          <p className="text-slate-300">اللينك مش هيتفعل غير بموافقة الإدارة. لحد ما يتفعل تقدر تبيع بطلبات واتساب عادي.</p>
        </div>
        <Button size="sm" onClick={openRequest}>
          <Send aria-hidden="true" />
          {rejected ? "ابعت طلب جديد" : "اطلب تفعيل اللينك"}
        </Button>
      </div>
      {rejected ? (
        <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/[0.06] p-3">
          <MessageSquareReply aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <div className="space-y-1">
            <p className="text-xs text-slate-400">
              رد الإدارة على طلبك{rejected.decidedAt ? ` (${dateFmt.format(new Date(rejected.decidedAt))})` : ""}:
            </p>
            <p className="font-semibold text-slate-100">{rejected.adminReply}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Shown on a product card while the link awaits approval: the link is visible but not copyable. */
export function LockedLink({ previewLink, productName }: { previewLink: string; productName: string }) {
  const ctx = useLinkAccess();
  if (!ctx || ctx.state !== "locked") return null;
  return (
    <button
      type="button"
      onClick={ctx.openRequest}
      disabled={ctx.pending}
      title={ctx.pending ? "طلب التفعيل قيد المراجعة" : `اطلب تفعيل لينك ${productName}`}
      className="col-span-2 flex flex-col gap-1 rounded-xl border border-dashed border-gold/40 bg-ink/40 p-2.5 text-start hover:border-gold disabled:cursor-default disabled:hover:border-gold/40"
    >
      <span className="flex items-center gap-2 text-xs font-bold text-gold">
        <Lock aria-hidden="true" className="h-3.5 w-3.5" />
        {ctx.pending ? "لينك الإحالة — طلب التفعيل قيد المراجعة" : "لينك الإحالة — اضغط لطلب التفعيل"}
      </span>
      <span dir="ltr" className="block truncate text-[11px] text-slate-500">
        {previewLink}
      </span>
      <span className="text-[10px] text-slate-400">مش هيتفعل غير بموافقة الإدارة</span>
    </button>
  );
}
