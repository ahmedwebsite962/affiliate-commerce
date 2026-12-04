"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema } from "@/lib/validation/auth";
import { generateAffiliateCode } from "@/lib/domain/affiliate-code";
import { homePathFor } from "./roles";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
};

function formValues(formData: FormData, keys: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) {
    const v = formData.get(k);
    out[k] = typeof v === "string" ? v : "";
  }
  return out;
}

function firstErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = formValues(formData, ["email"]);
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), values };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return { error: "الإيميل ده لسه متأكدش. افتح رسالة التأكيد في بريدك، أو كلّم الإدارة.", values };
    }
    return { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة", values };
  }

  const user = await db().user.findUnique({
    where: { id: data.user.id },
    select: { role: true, isActive: true, affiliate: { select: { status: true } } },
  });
  if (user && !user.isActive) {
    await supabase.auth.signOut();
    return { error: "الحساب ده متوقف. تواصل مع الإدارة.", values };
  }
  if (!user) {
    await supabase.auth.signOut();
    return { error: "الحساب غير مكتمل. تواصل مع الإدارة.", values };
  }

  redirect(homePathFor(user.role, user.affiliate?.status ?? null));
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = formValues(formData, ["fullName", "email", "phone", "governorate"]);
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    governorate: formData.get("governorate"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), values };
  const input = parsed.data;

  const existing = await db().user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) return { fieldErrors: { email: "البريد ده مسجّل قبل كده" }, values };

  // Created server-side and pre-confirmed: every affiliate is approved by the admin anyway, and
  // Supabase confirmation e-mails are heavily rate-limited (a blocked first login is the worse outcome).
  const admin = supabaseAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.status === 422) {
      return { fieldErrors: { email: "البريد ده مسجّل قبل كده" }, values };
    }
    if (error?.code === "weak_password") {
      return { fieldErrors: { password: "كلمة المرور ضعيفة، جرّب واحدة أطول فيها أرقام وحروف" }, values };
    }
    console.error("[register] createUser failed", error?.code ?? error?.message);
    return { error: "تعذّر إنشاء الحساب، حاول مرة أخرى.", values };
  }
  const authUserId = data.user.id;

  // Create the user + pending affiliate atomically; retry on the (rare) code collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db().$transaction(async (tx) => {
        await tx.user.create({
          data: {
            id: authUserId,
            email: input.email,
            fullName: input.fullName,
            phone: input.phone,
            role: "affiliate",
          },
        });
        await tx.affiliate.create({
          data: {
            userId: authUserId,
            code: generateAffiliateCode(),
            phone: input.phone,
            governorate: input.governorate,
            status: "pending",
          },
        });
      });
      break;
    } catch (e) {
      const isCodeCollision =
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002" &&
        JSON.stringify(e.meta ?? {}).includes("code");
      if (!isCodeCollision || attempt === 4) {
        // Do not leave an auth user without our user/affiliate rows (the e-mail would be blocked forever).
        await admin.auth.admin.deleteUser(authUserId).catch(() => undefined);
        throw e;
      }
    }
  }

  // Start the session right away.
  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
  if (signInError) redirect("/login");
  redirect("/pending-approval");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
