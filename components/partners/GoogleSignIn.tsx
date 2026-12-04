"use client";

import { useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { googleSignInAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

const OAUTH_ERRORS: Record<string, string> = {
  google: "تعذّر الدخول بجوجل. حاول تاني، أو ادخل بالإيميل وكلمة المرور.",
  disabled: "الحساب ده متوقف. تواصل مع الإدارة.",
};

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.07-1.07-.15-1.11Z" />
    </svg>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" size="lg" className="w-full" disabled={pending} title={label}>
      <GoogleMark />
      {pending ? "جاري التحويل لجوجل…" : label}
    </Button>
  );
}

/** "Continue with Google" + an "or" divider. Shows ?error= coming back from the OAuth callback. */
export function GoogleSignIn({ label = "الدخول بحساب جوجل" }: { label?: string }) {
  const error = useSearchParams().get("error");
  const message = error ? OAUTH_ERRORS[error] : undefined;
  return (
    <div className="mb-4 space-y-4">
      {message ? (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {message}
        </p>
      ) : null}
      <form action={googleSignInAction}>
        <SubmitButton label={label} />
      </form>
      <div className="flex items-center gap-3 text-xs text-slate-500" role="separator" aria-label="أو">
        <span className="h-px flex-1 bg-white/10" />
        أو
        <span className="h-px flex-1 bg-white/10" />
      </div>
    </div>
  );
}
