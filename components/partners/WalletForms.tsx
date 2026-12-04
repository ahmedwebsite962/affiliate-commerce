"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import {
  deletePayoutMethodAction,
  requestPayoutAction,
  savePayoutMethodAction,
  setDefaultPayoutMethodAction,
  type WalletActionResult,
} from "@/lib/affiliates/wallet-actions";
import { PAYOUT_METHOD_LABEL } from "@/lib/domain/payout";
import type { PayoutMethodType } from "@/lib/generated/prisma/enums";
import { cn } from "@/lib/utils";

export type MethodView = { id: string; type: PayoutMethodType; accountName: string; masked: string; bankName: string | null; isDefault: boolean };

function Status({ msg }: { msg: WalletActionResult | null }) {
  if (!msg) return null;
  return <p role="status" className={cn("text-sm", msg.ok ? "text-success" : "text-danger")}>{msg.message}</p>;
}

export function PayoutRequestForm({
  methods, balanceEgp, minPayoutEgp, hasOpenRequest,
}: { methods: MethodView[]; balanceEgp: number; minPayoutEgp: number; hasOpenRequest: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<WalletActionResult | null>(null);
  const defaultMethod = methods.find((m) => m.isDefault) ?? methods[0];
  const blocked = hasOpenRequest ? "عندك طلب سحب مفتوح. استنى لما يتراجع."
    : methods.length === 0 ? "ضيف وسيلة استلام الأول (تحت)."
    : balanceEgp < minPayoutEgp ? `رصيدك أقل من الحد الأدنى للسحب (${minPayoutEgp.toLocaleString("ar-EG")} ج.م).`
    : null;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const res = await requestPayoutAction({ amount: String(fd.get("amount") ?? ""), payoutMethodId: fd.get("payoutMethodId") });
          setMsg(res);
        });
      }}
    >
      {blocked ? <p className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">{blocked}</p> : null}
      <fieldset disabled={Boolean(blocked) || pending} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field id="amount" label="المبلغ (جنيه)" hint={`المتاح: ${balanceEgp.toLocaleString("ar-EG")} ج.م`}>
          <Input id="amount" name="amount" inputMode="decimal" dir="ltr" required defaultValue={balanceEgp >= minPayoutEgp ? String(balanceEgp) : ""} />
        </Field>
        <Field id="payoutMethodId" label="هتستلم على">
          <Select id="payoutMethodId" name="payoutMethodId" defaultValue={defaultMethod?.id ?? ""} required>
            {methods.map((m) => (
              <option key={m.id} value={m.id}>{PAYOUT_METHOD_LABEL[m.type]} — {m.masked}</option>
            ))}
          </Select>
        </Field>
        <Button type="submit" size="lg">{pending ? "جاري الإرسال…" : "اطلب سحب"}</Button>
      </fieldset>
      <Status msg={msg} />
    </form>
  );
}

export function PayoutMethods({ methods }: { methods: MethodView[] }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<WalletActionResult | null>(null);
  const [type, setType] = useState<PayoutMethodType>("vodafone_cash");
  const run = (fn: () => Promise<WalletActionResult>) => start(async () => setMsg(await fn()));

  return (
    <div className="space-y-5">
      {methods.length ? (
        <ul className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.07]">
          {methods.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <span className="font-bold text-slate-100">{PAYOUT_METHOD_LABEL[m.type]}</span>
              <span className="text-slate-400">{m.accountName}{m.bankName ? ` • ${m.bankName}` : ""}</span>
              <span dir="ltr" className="text-slate-300">{m.masked}</span>
              {m.isDefault ? (
                <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold">الأساسية</span>
              ) : (
                <button type="button" disabled={pending} onClick={() => run(() => setDefaultPayoutMethodAction(m.id))} className="text-xs font-bold text-azure hover:text-gold">
                  اجعلها الأساسية
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deletePayoutMethodAction(m.id))}
                aria-label={`حذف ${PAYOUT_METHOD_LABEL[m.type]} ${m.masked}`}
                title="حذف"
                className="ms-auto rounded-lg p-1.5 text-slate-500 hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">لسه مضفتش وسيلة استلام.</p>
      )}

      <form
        className="space-y-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const form = e.currentTarget;
          run(async () => {
            const res = await savePayoutMethodAction({
              type,
              accountName: fd.get("accountName"),
              accountNumber: fd.get("accountNumber"),
              bankName: fd.get("bankName") ?? undefined,
            });
            if (res.ok) form.reset();
            return res;
          });
        }}
      >
        <h3 className="text-sm font-extrabold text-white">إضافة وسيلة استلام</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="type" label="النوع">
            <Select id="type" value={type} onChange={(e) => setType(e.target.value as PayoutMethodType)}>
              {(Object.keys(PAYOUT_METHOD_LABEL) as PayoutMethodType[]).map((t) => (
                <option key={t} value={t}>{PAYOUT_METHOD_LABEL[t]}</option>
              ))}
            </Select>
          </Field>
          <Field id="accountName" label="اسم صاحب الحساب">
            <Input id="accountName" name="accountName" autoComplete="name" required />
          </Field>
          <Field
            id="accountNumber"
            label={type === "vodafone_cash" ? "رقم المحفظة" : type === "instapay" ? "عنوان إنستاباي أو الموبايل" : "رقم الحساب / IBAN"}
          >
            <Input id="accountNumber" name="accountNumber" dir="ltr" required inputMode={type === "vodafone_cash" ? "tel" : "text"} />
          </Field>
          {type === "bank_account" ? (
            <Field id="bankName" label="اسم البنك">
              <Input id="bankName" name="bankName" required />
            </Field>
          ) : null}
        </div>
        <Button type="submit" variant="outline" disabled={pending}>{pending ? "جاري الحفظ…" : "حفظ الوسيلة"}</Button>
      </form>
      <Status msg={msg} />
    </div>
  );
}
