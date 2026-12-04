"use client";

import { useActionState } from "react";
import { completeProfileAction, signOutAction, type AuthFormState } from "@/lib/auth/actions";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

export function CompleteProfileForm({ email, suggestedName }: { email: string; suggestedName: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(completeProfileAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const err = (k: string) => ({ "aria-invalid": Boolean(fe[k]), "aria-describedby": fe[k] ? `${k}-error` : undefined });
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4" noValidate>
        {state.error ? (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <p className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
          الحساب: <span dir="ltr" className="font-bold text-gold">{email}</span>
        </p>
        <Field id="fullName" label="الاسم بالكامل" error={fe.fullName}>
          <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={v.fullName ?? suggestedName} {...err("fullName")} />
        </Field>
        <Field id="phone" label="رقم الموبايل (واتساب)" error={fe.phone} hint="مثال: 01012345678">
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required defaultValue={v.phone} {...err("phone")} />
        </Field>
        <Field id="governorate" label="المحافظة" error={fe.governorate}>
          <Select id="governorate" name="governorate" required defaultValue={v.governorate ?? ""} {...err("governorate")}>
            <option value="" disabled>اختر المحافظة</option>
            {EGYPT_GOVERNORATES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </Select>
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "جاري الحفظ…" : "إرسال طلب الانضمام"}
        </Button>
      </form>
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" className="w-full">مش أنا؟ خروج</Button>
      </form>
    </div>
  );
}
