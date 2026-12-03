/**
 * Seed script.
 *  - Always: the settings row + EasyOrders status mappings (needed in every environment).
 *  - Demo data (Arabic, realistic) only when SEED_DEMO=1 — never run that against production.
 *
 *   npx prisma db seed                 → base config only
 *   SEED_DEMO=1 npx prisma db seed     → base config + demo data
 *
 * Demo users get fixed fake UUIDs (they have no Supabase login). To log in yourself,
 * register on the partners site, then run: npm run user:set-role -- you@mail.com owner
 */
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import type { OrderStage } from "../lib/generated/prisma/enums";
import { DEFAULT_SHIPPING_EGP } from "../lib/domain/shipping-defaults";

loadEnv({ path: ".env.local" });
loadEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL / DIRECT_URL is not set");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/**
 * EasyOrders statuses as documented (Update Order Status page). The admin can edit
 * these mappings; confirm the real list with the store owner before going live.
 */
const STATUS_MAPPINGS: { eoStatus: string; stage: OrderStage; label: string }[] = [
  { eoStatus: "pending", stage: "new", label: "جديد" },
  { eoStatus: "pending_payment", stage: "new", label: "في انتظار الدفع" },
  { eoStatus: "confirmed", stage: "confirmed", label: "مؤكد" },
  { eoStatus: "paid", stage: "confirmed", label: "مدفوع" },
  { eoStatus: "processing", stage: "preparing", label: "جاري التجهيز" },
  { eoStatus: "waiting_for_pickup", stage: "preparing", label: "في انتظار شركة الشحن" },
  { eoStatus: "in_delivery", stage: "shipped", label: "مع المندوب" },
  { eoStatus: "delivered", stage: "delivered", label: "تم التوصيل" },
  { eoStatus: "canceled", stage: "cancelled", label: "ملغي" },
  { eoStatus: "paid_failed", stage: "cancelled", label: "فشل الدفع" },
  { eoStatus: "returning_from_delivery", stage: "refused", label: "مرتجع من المندوب (رفض استلام)" },
  { eoStatus: "request_refund", stage: "delivered", label: "طلب استرجاع" },
  { eoStatus: "refund_in_progress", stage: "returned", label: "جاري الاسترجاع" },
  { eoStatus: "refunded", stage: "returned", label: "تم الاسترجاع" },
];

async function seedBase(): Promise<void> {
  await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  for (const m of STATUS_MAPPINGS) {
    // Never overwrite an admin's edits.
    await prisma.statusMapping.upsert({ where: { eoStatus: m.eoStatus }, update: {}, create: m });
  }
  const rates = Object.entries(DEFAULT_SHIPPING_EGP);
  for (const [governorate, egp] of rates) {
    await prisma.shippingRate.upsert({ where: { governorate }, update: {}, create: { governorate, price: egp * 100 } });
  }
  console.log(`✓ settings + ${STATUS_MAPPINGS.length} status mappings + ${rates.length} shipping rates`);
}

// ─────────────────────────────── demo data

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
const EGP = (n: number) => Math.round(n * 100);
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);
const rateOf = (amount: number, bp: number) => Math.floor((amount * bp + 5000) / 10_000);

const OWNER = uuid(1);
const STAFF = uuid(2);

const AFFILIATES = [
  { user: uuid(11), id: uuid(111), code: "MPAHMD7", name: "أحمد سامي", email: "ahmed.demo@example.com", phone: "01012345671", gov: "القاهرة", status: "active" as const },
  { user: uuid(12), id: uuid(112), code: "MPMRNA3", name: "مرنا خالد", email: "marna.demo@example.com", phone: "01112345672", gov: "الإسكندرية", status: "active" as const },
  { user: uuid(13), id: uuid(113), code: "MPYSF9K", name: "يوسف عادل", email: "youssef.demo@example.com", phone: "01212345673", gov: "الدقهلية", status: "active" as const },
  { user: uuid(14), id: uuid(114), code: "MPHND2Q", name: "هند مصطفى", email: "hend.demo@example.com", phone: "01512345674", gov: "أسيوط", status: "pending" as const },
];

const PRODUCTS = [
  { id: uuid(201), eo: "demo-eo-1", slug: "serving-set-knives", name: "طقم توزيع وسكاكين مطبخ 19 قطعة", price: 699, sale: 599, rate: 1000 },
  { id: uuid(202), eo: "demo-eo-2", slug: "vitamin-c-serum", name: "سيروم فيتامين سي للنضارة 30 مل", price: 450, sale: null, rate: 1000 },
  { id: uuid(203), eo: "demo-eo-3", slug: "shea-body-butter", name: "زبدة الشيا للجسم 250 جم", price: 320, sale: 280, rate: 1200 },
  { id: uuid(204), eo: "demo-eo-4", slug: "argan-hair-oil", name: "زيت الأرجان الأصلي للشعر", price: 380, sale: null, rate: 800 },
  { id: uuid(205), eo: "demo-eo-5", slug: "gift-care-set", name: "مجموعة هدايا العناية الفاخرة", price: 1250, sale: 1100, rate: 1500 },
  { id: uuid(206), eo: "demo-eo-6", slug: "coffee-scrub", name: "سكراب القهوة للجسم", price: 220, sale: null, rate: null }, // no rate → hidden from catalog
];

type DemoOrder = {
  n: number;
  aff: number | null; // index in AFFILIATES, null = direct
  source: "direct" | "link" | "whatsapp";
  product: number;
  qty: number;
  sellAt?: number; // EGP, WhatsApp markup price
  eoStatus: string;
  stage: OrderStage;
  daysAgo: number;
  customer: string;
  gov: string;
};

const ORDERS: DemoOrder[] = [
  { n: 1, aff: 0, source: "link", product: 1, qty: 2, eoStatus: "delivered", stage: "delivered", daysAgo: 25, customer: "سارة محمود", gov: "القاهرة" },
  { n: 2, aff: 0, source: "whatsapp", product: 1, qty: 1, sellAt: 550, eoStatus: "delivered", stage: "delivered", daysAgo: 20, customer: "منى إبراهيم", gov: "الجيزة" },
  { n: 3, aff: 0, source: "link", product: 4, qty: 1, eoStatus: "delivered", stage: "delivered", daysAgo: 5, customer: "ريهام علي", gov: "القليوبية" },
  { n: 4, aff: 0, source: "link", product: 2, qty: 3, eoStatus: "in_delivery", stage: "shipped", daysAgo: 2, customer: "دعاء حسن", gov: "الشرقية" },
  { n: 5, aff: 1, source: "whatsapp", product: 0, qty: 1, sellAt: 699, eoStatus: "delivered", stage: "delivered", daysAgo: 30, customer: "كريم فؤاد", gov: "الإسكندرية" },
  { n: 6, aff: 1, source: "link", product: 3, qty: 2, eoStatus: "canceled", stage: "cancelled", daysAgo: 10, customer: "نهى سعيد", gov: "البحيرة" },
  { n: 7, aff: 1, source: "link", product: 2, qty: 1, eoStatus: "pending", stage: "new", daysAgo: 0, customer: "آية رمضان", gov: "الإسكندرية" },
  { n: 8, aff: 2, source: "link", product: 1, qty: 1, eoStatus: "returning_from_delivery", stage: "refused", daysAgo: 8, customer: "محمد طارق", gov: "الدقهلية" },
  { n: 9, aff: 2, source: "whatsapp", product: 4, qty: 1, sellAt: 1250, eoStatus: "confirmed", stage: "confirmed", daysAgo: 1, customer: "إسراء نبيل", gov: "الغربية" },
  { n: 10, aff: null, source: "direct", product: 0, qty: 1, eoStatus: "delivered", stage: "delivered", daysAgo: 12, customer: "عمرو ياسر", gov: "المنوفية" },
];

async function seedDemo(): Promise<void> {
  const users = [
    { id: OWNER, email: "owner.demo@example.com", fullName: "صاحب المتجر", role: "owner" as const },
    { id: STAFF, email: "staff.demo@example.com", fullName: "موظف خدمة العملاء", role: "staff" as const },
    ...AFFILIATES.map((a) => ({ id: a.user, email: a.email, fullName: a.name, phone: a.phone, role: "affiliate" as const })),
  ];
  for (const u of users) await prisma.user.upsert({ where: { id: u.id }, update: {}, create: u });

  for (const a of AFFILIATES) {
    await prisma.affiliate.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        userId: a.user,
        code: a.code,
        phone: a.phone,
        governorate: a.gov,
        status: a.status,
        approvedAt: a.status === "active" ? daysAgo(40) : null,
        approvedById: a.status === "active" ? OWNER : null,
        payoutMethods:
          a.status === "active"
            ? { create: { type: "vodafone_cash", accountName: a.name, accountNumber: a.phone, isDefault: true } }
            : undefined,
      },
    });
  }

  for (const p of PRODUCTS) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        eoProductId: p.eo,
        slug: p.slug,
        name: p.name,
        price: EGP(p.price),
        salePrice: p.sale ? EGP(p.sale) : null,
        images: [],
        quantity: 50,
        commissionRateBp: p.rate,
        affiliateEnabled: p.rate !== null,
        lastSyncedAt: new Date(),
      },
    });
  }

  for (const a of AFFILIATES.slice(0, 3)) {
    for (const p of PRODUCTS.slice(0, 3)) {
      await prisma.affiliateProduct.upsert({
        where: { affiliateId_productId: { affiliateId: a.id, productId: p.id } },
        update: {},
        create: { affiliateId: a.id, productId: p.id },
      });
    }
  }

  const settings = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });

  for (const o of ORDERS) {
    const orderId = uuid(1000 + o.n);
    if (await prisma.order.findUnique({ where: { id: orderId } })) continue;

    const p = PRODUCTS[o.product];
    const aff = o.aff === null ? null : AFFILIATES[o.aff];
    const storeUnit = EGP(p.sale ?? p.price);
    const sellUnit = o.sellAt ? EGP(o.sellAt) : storeUnit;
    const rate = aff ? (p.rate ?? 0) : 0;
    const commissionAmount = rateOf(storeUnit * o.qty, rate);
    const markupAmount = (sellUnit - storeUnit) * o.qty;
    const subtotal = sellUnit * o.qty;
    const shipping = EGP(60);
    const created = daysAgo(o.daysAgo);
    const delivered = o.stage === "delivered" ? daysAgo(Math.max(o.daysAgo - 2, 0)) : null;

    await prisma.$transaction(async (tx) => {
      await tx.order.create({
        data: {
          id: orderId,
          eoOrderId: `demo-order-${o.n}`,
          eoOrderNumber: String(50_000 + o.n),
          affiliateId: aff?.id ?? null,
          source: o.source,
          eoStatus: o.eoStatus,
          stage: o.stage,
          customerName: o.customer,
          customerPhone: `0100000${String(1000 + o.n).padStart(4, "0")}`,
          governorate: o.gov,
          address: "عنوان تجريبي — شارع الجمهورية",
          subtotal,
          shippingCost: shipping,
          total: subtotal + shipping,
          createdAt: created,
          deliveredAt: delivered,
          createdById: o.source === "whatsapp" ? STAFF : null,
          items: {
            create: {
              productId: p.id,
              eoProductId: p.eo,
              productName: p.name,
              qty: o.qty,
              storeUnitPrice: storeUnit,
              affiliateUnitPrice: sellUnit,
              commissionRateSnapshot: rate,
              commissionAmount,
              markupAmount,
            },
          },
        },
      });

      if (!aff) return;

      // Commission state follows the lifecycle table.
      const eligibleAt = delivered
        ? new Date(delivered.getTime() + settings.returnWindowDays * 86_400_000)
        : null;
      const status =
        o.stage === "cancelled" || o.stage === "refused" || o.stage === "returned"
          ? "cancelled"
          : o.stage === "delivered"
            ? eligibleAt && eligibleAt <= new Date()
              ? "approved"
              : "holding"
            : "pending";

      const commission = await tx.commission.create({
        data: {
          orderId,
          affiliateId: aff.id,
          commissionAmount,
          markupAmount,
          amount: commissionAmount + markupAmount,
          status,
          eligibleAt,
          approvedAt: status === "approved" ? eligibleAt : null,
          cancelledAt: status === "cancelled" ? created : null,
        },
      });

      if (status === "approved") {
        await tx.ledgerEntry.create({
          data: {
            affiliateId: aff.id,
            type: "commission_approved",
            amount: commission.amount,
            commissionId: commission.id,
            createdAt: eligibleAt ?? new Date(),
          },
        });
      }
    });
  }

  console.log(`✓ demo: ${users.length} users, ${PRODUCTS.length} products, ${ORDERS.length} orders`);
}

async function main(): Promise<void> {
  await seedBase();
  if (process.env.SEED_DEMO === "1") await seedDemo();
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
