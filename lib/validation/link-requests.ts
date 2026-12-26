import { z } from "zod";

export const LINK_REQUEST_MESSAGE_MIN = 5;
export const LINK_REQUEST_MESSAGE_MAX = 500;
export const LINK_REQUEST_REPLY_MAX = 500;

export const linkRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(LINK_REQUEST_MESSAGE_MIN, "اكتب طلبك في كلمتين على الأقل")
    .max(LINK_REQUEST_MESSAGE_MAX, "الطلب طويل، اختصره شوية"),
});

export const linkDecisionSchema = z
  .object({
    requestId: z.uuid(),
    decision: z.enum(["approve", "reject"]),
    reply: z.string().trim().max(LINK_REQUEST_REPLY_MAX, "الرد طويل").optional().default(""),
  })
  .refine((v) => v.decision === "approve" || v.reply.length >= 3, {
    message: "اكتب سبب الرفض عشان يوصل للمسوّق",
    path: ["reply"],
  });
