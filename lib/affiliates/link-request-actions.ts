"use server";

import { revalidatePath } from "next/cache";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { getSettings } from "@/lib/settings";
import { linkRequestSchema } from "@/lib/validation/link-requests";

export type LinkRequestResult = { ok: true } | { ok: false; message: string };

const MAX_REQUESTS_PER_DAY = 3;

export async function requestLinkActivationAction(input: unknown): Promise<LinkRequestResult> {
  const { affiliate } = await requireActiveAffiliate();
  const parsed = linkRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة." };

  const [settings, current] = await Promise.all([
    getSettings(),
    db().affiliate.findUniqueOrThrow({ where: { id: affiliate.id }, select: { linkEnabled: true } }),
  ]);
  if (!settings.affiliateLinksEnabled) return { ok: false, message: "روابط الإحالة متوقفة حالياً للكل." };
  if (current.linkEnabled) return { ok: false, message: "لينك الإحالة بتاعك متفعّل بالفعل." };

  const recent = await db().linkRequest.count({
    where: { affiliateId: affiliate.id, createdAt: { gte: new Date(Date.now() - 86_400_000) } },
  });
  if (recent >= MAX_REQUESTS_PER_DAY) return { ok: false, message: "بعت طلبات كتير النهارده. استنى رد الإدارة." };

  try {
    await db().linkRequest.create({ data: { affiliateId: affiliate.id, message: parsed.data.message } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, message: "عندك طلب لسه مستني رد الإدارة." };
    }
    throw e;
  }
  revalidatePath("/partners/catalog");
  revalidatePath("/partners/my-products");
  revalidatePath("/partners/dashboard");
  return { ok: true };
}
