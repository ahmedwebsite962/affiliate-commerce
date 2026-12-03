"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type AuthFormState } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signInAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Field id="email" label="البريد الإلكتروني" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" dir="ltr" required
          defaultValue={state.values?.email} aria-invalid={Boolean(fe.email)} aria-describedby={fe.email ? "email-error" : undefined} />
      </Field>
      <Field id="password" label="كلمة المرور" error={fe.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required
          aria-invalid={Boolean(fe.password)} aria-describedby={fe.password ? "password-error" : undefined} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "جاري الدخول…" : "دخول"}
      </Button>
      <p className="text-center text-xs text-slate-400">
        لسه مش مسجّل؟{" "}
        <Link href="/register" title="إنشاء حساب مسوّق" className="font-bold text-gold hover:text-azure">
          سجّل كمسوّق
        </Link>
      </p>
    </form>
  );
}
