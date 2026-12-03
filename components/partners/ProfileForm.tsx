"use client";

import { useActionState } from "react";
import { updateAffiliateProfileAction, type ProfileFormState } from "@/lib/affiliates/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { EGYPT_GOVERNORATES } from "@/lib/validation/governorates";

export function ProfileForm({ initial }: { initial: { fullName: string; phone: string; governorate: string } }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(updateAffiliateProfileAction, {});
  const fe = state.errors ?? {};
  const err = (k: string) => ({ "aria-invalid": Boolean(fe[k]), "aria-describedby": fe[k] ? `${k}-error` : undefined });
  return (
    <form action={action} className="max-w-lg space-y-4" noValidate>
      {state.message ? (
        <p role="status" className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">{state.message}</p>
      ) : null}
      <Field id="fullName" label="الاسم بالكامل" error={fe.fullName}>
        <Input id="fullName" name="fullName" autoComplete="name" defaultValue={initial.fullName} {...err("fullName")} />
      </Field>
      <Field id="phone" label="رقم الموبايل (واتساب)" error={fe.phone}>
        <Input id="phone" name="phone" type="tel" dir="ltr" autoComplete="tel" defaultValue={initial.phone} {...err("phone")} />
      </Field>
      <Field id="governorate" label="المحافظة" error={fe.governorate}>
        <Select id="governorate" name="governorate" defaultValue={initial.governorate} {...err("governorate")}>
          {EGYPT_GOVERNORATES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </Select>
      </Field>
      <Button type="submit" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ"}</Button>
    </form>
  );
}
