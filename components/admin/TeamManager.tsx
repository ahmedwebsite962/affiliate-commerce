"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Lock, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { addTeamMemberAction, updateTeamMemberAction } from "@/lib/admin/actions/team";
import { OWNER_ONLY_LABELS, PERMISSIONS } from "@/lib/auth/permissions";
import type { StaffPermission } from "@/lib/generated/prisma/enums";
import { cn } from "@/lib/utils";

export type TeamMember = {
  id: string;
  fullName: string;
  email: string;
  role: "owner" | "staff";
  permissions: StaffPermission[];
  isActive: boolean;
  isSelf: boolean;
};

type Msg = { ok: boolean; text: string } | null;

function PermissionPicker({
  idPrefix,
  role,
  value,
  onChange,
  disabled,
}: {
  idPrefix: string;
  role: "owner" | "staff";
  value: StaffPermission[];
  onChange: (v: StaffPermission[]) => void;
  disabled?: boolean;
}) {
  if (role === "owner") {
    return <p className="rounded-xl bg-gold/10 p-3 text-xs text-gold">المالك عنده كل الصلاحيات، ومنها: {OWNER_ONLY_LABELS.join("، ")}.</p>;
  }
  return (
    <fieldset disabled={disabled} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <legend className="sr-only">الصلاحيات</legend>
      {PERMISSIONS.map((p) => {
        const id = `${idPrefix}-${p.key}`;
        const checked = value.includes(p.key);
        return (
          <label key={p.key} htmlFor={id} className={cn("flex cursor-pointer items-start gap-2 rounded-xl border p-3", checked ? "border-gold/50 bg-gold/5" : "border-white/10")}>
            <input
              id={id}
              type="checkbox"
              checked={checked}
              onChange={(e) => onChange(e.target.checked ? [...value, p.key] : value.filter((x) => x !== p.key))}
              className="mt-0.5 h-4 w-4"
            />
            <span>
              <span className="block text-sm font-bold text-white">{p.label}</span>
              <span className="block text-[11px] text-slate-400">{p.hint}</span>
            </span>
          </label>
        );
      })}
      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 sm:col-span-2">
        <Lock aria-hidden="true" className="h-3.5 w-3.5" /> للمالك بس دايماً: {OWNER_ONLY_LABELS.join("، ")}.
      </p>
    </fieldset>
  );
}

function AddMember() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [role, setRole] = useState<"owner" | "staff">("staff");
  const [perms, setPerms] = useState<StaffPermission[]>(["affiliates_view", "orders_view", "whatsapp_manage"]);
  const [msg, setMsg] = useState<Msg>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        start(async () => {
          const res = await addTeamMemberAction({
            fullName: fd.get("fullName"), email: fd.get("email"), password: fd.get("password"), role, permissions: perms,
          });
          setMsg(res.ok ? { ok: true, text: res.message ?? "تم." } : { ok: false, text: res.message });
          if (res.ok) {
            form.reset();
            router.refresh();
          }
        });
      }}
      className="space-y-4 rounded-2xl border border-gold/25 bg-surface-2 p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-white"><UserPlus aria-hidden="true" className="h-5 w-5 text-gold" /> إضافة عضو للفريق</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Field id="tm-name" label="الاسم"><Input id="tm-name" name="fullName" required /></Field>
        <Field id="tm-email" label="الإيميل"><Input id="tm-email" name="email" type="email" dir="ltr" required /></Field>
        <Field id="tm-password" label="كلمة المرور" hint="للحساب الجديد بس (8 حروف على الأقل)"><Input id="tm-password" name="password" type="text" dir="ltr" autoComplete="new-password" /></Field>
        <Field id="tm-role" label="النوع">
          <Select id="tm-role" value={role} onChange={(e) => setRole(e.target.value as "owner" | "staff")}>
            <option value="staff">موظف (صلاحيات محددة)</option>
            <option value="owner">مالك (كل الصلاحيات)</option>
          </Select>
        </Field>
      </div>
      <PermissionPicker idPrefix="new" role={role} value={perms} onChange={setPerms} />
      <Button type="submit" disabled={pending}>{pending ? "جاري الإضافة…" : "إضافة"}</Button>
      {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
    </form>
  );
}

function MemberCard({ m }: { m: TeamMember }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [role, setRole] = useState(m.role);
  const [perms, setPerms] = useState<StaffPermission[]>(m.permissions);
  const [msg, setMsg] = useState<Msg>(null);
  const save = (isActive: boolean) =>
    start(async () => {
      const res = await updateTeamMemberAction({ userId: m.id, role, permissions: perms, isActive });
      setMsg(res.ok ? { ok: true, text: res.message ?? "تم." } : { ok: false, text: res.message });
      if (res.ok) router.refresh();
    });
  return (
    <article className={cn("space-y-4 rounded-2xl border p-5", m.isActive ? "border-white/[0.07] bg-white/[0.02]" : "border-danger/30 bg-danger/5 opacity-80")}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-white">
            {m.fullName} {m.isSelf ? <span className="text-xs text-gold">(انت)</span> : null}
            {!m.isActive ? <span className="ms-2 text-xs text-danger">موقوف</span> : null}
          </h3>
          <p className="text-xs text-slate-400" dir="ltr">{m.email}</p>
        </div>
        <label htmlFor={`role-${m.id}`} className="sr-only">النوع</label>
        <Select id={`role-${m.id}`} value={role} disabled={m.isSelf} onChange={(e) => setRole(e.target.value as "owner" | "staff")} className="h-10 w-56">
          <option value="staff">موظف (صلاحيات محددة)</option>
          <option value="owner">مالك (كل الصلاحيات)</option>
        </Select>
      </header>
      <PermissionPicker idPrefix={m.id} role={role} value={perms} onChange={setPerms} />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={pending} onClick={() => save(m.isActive)}>حفظ</Button>
        {!m.isSelf ? (
          m.isActive ? (
            <Button size="sm" variant="danger" disabled={pending} onClick={() => save(false)}>إيقاف الحساب</Button>
          ) : (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => save(true)}>تفعيل الحساب</Button>
          )
        ) : null}
        {msg ? <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</p> : null}
      </div>
    </article>
  );
}

export function TeamManager({ members }: { members: TeamMember[] }) {
  return (
    <div className="space-y-6">
      <AddMember />
      <section aria-labelledby="team-list" className="space-y-3">
        <h2 id="team-list" className="text-lg font-extrabold text-white">أعضاء الفريق</h2>
        {members.map((m) => <MemberCard key={m.id} m={m} />)}
      </section>
    </div>
  );
}
