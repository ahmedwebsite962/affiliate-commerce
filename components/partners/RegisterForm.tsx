"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthFormState } from "@/lib/auth/actions";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

export function RegisterForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(registerAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const err = (k: string) => ({ "aria-invalid": Boolean(fe[k]), "aria-describedby": fe[k] ? `${k}-error` : undefined });
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Field id="fullName" label="الاسم بالكامل" error={fe.fullName}>
        <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={v.fullName} {...err("fullName")} />
      </Field>
      <Field id="email" label="البريد الإلكتروني" error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" dir="ltr" required defaultValue={v.email} {...err("email")} />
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
      <Field id="password" label="كلمة المرور" error={fe.password} hint="8 حروف على الأقل">
        <Input id="password" name="password" type="password" autoComplete="new-password" dir="ltr" required {...err("password")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "جاري إنشاء الحساب…" : "إنشاء الحساب"}
      </Button>
      <p className="text-center text-xs text-slate-400">
        عندك حساب؟{" "}
        <Link href="/login" title="تسجيل دخول المسوّقين" className="font-bold text-gold hover:text-azure">
          سجّل دخول
        </Link>
      </p>
    </form>
  );
}
