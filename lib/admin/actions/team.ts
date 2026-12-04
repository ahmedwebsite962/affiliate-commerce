"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/admin/audit";
import { normalizePermissions } from "@/lib/auth/permissions";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { StaffPermission } from "@/lib/generated/prisma/enums";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { AdminActionResult } from "./affiliates";

const permissionsSchema = z.array(z.enum(Object.values(StaffPermission) as [StaffPermission, ...StaffPermission[]])).max(20);
const teamRole = z.enum(["staff", "owner"]);

const addSchema = z.object({
  fullName: z.string().trim().min(2, "اكتب الاسم").max(80),
  email: z.email("إيميل غير صحيح").trim().toLowerCase(),
  password: z.string().max(72).optional().default(""),
  role: teamRole,
  permissions: permissionsSchema,
});

async function findAuthUserId(email: string): Promise<string | null> {
  const admin = supabaseAdmin();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  return null;
}

/**
 * Owner-only: add a team member. An existing account (e.g. a registered affiliate) is promoted;
 * otherwise a confirmed login is created with the given password.
 */
export async function addTeamMemberAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "راجع البيانات." };
  const { fullName, email, password, role } = parsed.data;
  const permissions = role === "owner" ? [] : normalizePermissions(parsed.data.permissions);

  const existing = await db().user.findUnique({ where: { email }, select: { id: true, role: true, permissions: true, isActive: true } });
  if (existing) {
    if (existing.role !== "affiliate") return { ok: false, message: "الشخص ده في الفريق بالفعل. عدّل صلاحياته من القائمة." };
    await db().$transaction(async (tx) => {
      await tx.user.update({ where: { id: existing.id }, data: { role, permissions, isActive: true } });
      await writeAudit(tx, {
        actorId: actor.id, action: "team.add_existing", entityType: "user", entityId: existing.id,
        before: { role: existing.role, permissions: existing.permissions, isActive: existing.isActive },
        after: { role, permissions, isActive: true },
      });
    });
    revalidatePath("/partners/admin/team");
    return { ok: true, message: "اتضاف للفريق بحسابه الحالي (نفس كلمة المرور بتاعته)." };
  }

  if (password.length < 8) return { ok: false, message: "اكتب كلمة مرور 8 حروف على الأقل للحساب الجديد." };
  const admin = supabaseAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName },
  });
  let authId = data.user?.id ?? null;
  if (error) {
    if (error.code === "email_exists" || error.status === 422) authId = await findAuthUserId(email);
    else if (error.code === "weak_password") return { ok: false, message: "كلمة المرور ضعيفة." };
    if (!authId) {
      console.error("[team] createUser failed", error.code ?? error.message);
      return { ok: false, message: "تعذّر إنشاء الحساب." };
    }
  }
  await db().$transaction(async (tx) => {
    await tx.user.create({ data: { id: authId!, email, fullName, role, permissions } });
    await writeAudit(tx, { actorId: actor.id, action: "team.add", entityType: "user", entityId: authId!, after: { email, role, permissions } });
  });
  revalidatePath("/partners/admin/team");
  return { ok: true, message: "اتعمل الحساب. ابعتله الإيميل وكلمة المرور يدخل بيهم." };
}

const updateSchema = z.object({
  userId: z.uuid(),
  role: teamRole,
  permissions: permissionsSchema,
  isActive: z.boolean(),
});

/** Owner-only: change a member's role, permissions or disable the account. Never locks out the last owner. */
export async function updateTeamMemberAction(input: unknown): Promise<AdminActionResult> {
  const actor = await requireOwner();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "بيانات غير صحيحة." };
  const { userId, role, isActive } = parsed.data;
  const permissions = role === "owner" ? [] : normalizePermissions(parsed.data.permissions);

  if (userId === actor.id && (role !== "owner" || !isActive)) {
    return { ok: false, message: "مينفعش تشيل صلاحية المالك أو توقف حسابك انت. خلّي مالك تاني يعمل ده." };
  }

  return db().$transaction(async (tx) => {
    const before = await tx.user.findUnique({ where: { id: userId }, select: { role: true, permissions: true, isActive: true } });
    if (!before || before.role === "affiliate") return { ok: false, message: "العضو ده مش في الفريق." } as const;
    const losesOwner = before.role === "owner" && before.isActive && (role !== "owner" || !isActive);
    if (losesOwner) {
      const owners = await tx.user.count({ where: { role: "owner", isActive: true } });
      if (owners <= 1) return { ok: false, message: "لازم يفضل مالك واحد على الأقل." } as const;
    }
    await tx.user.update({ where: { id: userId }, data: { role, permissions, isActive } });
    await writeAudit(tx, { actorId: actor.id, action: "team.update", entityType: "user", entityId: userId, before, after: { role, permissions, isActive } });
    revalidatePath("/partners/admin/team");
    return { ok: true, message: "اتحفظ." } as const;
  });
}
