-- CreateEnum
CREATE TYPE "CheckoutIntentStatus" AS ENUM ('pending', 'succeeded', 'failed');

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "eo_hidden" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "show_hidden_products" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "return_window_days" SET DEFAULT 0;

-- CreateTable
CREATE TABLE "shipping_rates" (
    "governorate" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "shipping_rates_pkey" PRIMARY KEY ("governorate")
);

-- CreateTable
CREATE TABLE "checkout_intents" (
    "id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "status" "CheckoutIntentStatus" NOT NULL DEFAULT 'pending',
    "eo_order_id" TEXT,
    "order_id" UUID,
    "error" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "checkout_intents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "checkout_intents_idempotency_key_key" ON "checkout_intents"("idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "checkout_intents_order_id_key" ON "checkout_intents"("order_id");

-- CreateIndex
CREATE INDEX "checkout_intents_status_created_at_idx" ON "checkout_intents"("status", "created_at");

-- AddForeignKey
ALTER TABLE "checkout_intents" ADD CONSTRAINT "checkout_intents_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ── Hand-written
-- Hidden-in-EasyOrders products were previously stored as inactive; they are active now and
-- flagged eo_hidden (the next sync sets both correctly; this keeps the store consistent until then).
UPDATE "products" SET "is_active" = true, "eo_hidden" = true
WHERE "is_active" = false AND "last_synced_at" IS NOT NULL;

-- Owner decision 2026-12-04: commission withdrawable immediately on delivery.
UPDATE "settings" SET "return_window_days" = 0 WHERE "id" = 1;

ALTER TABLE "shipping_rates" ADD CONSTRAINT "shipping_rates_price_non_negative" CHECK ("price" >= 0);

ALTER TABLE "shipping_rates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "checkout_intents" ENABLE ROW LEVEL SECURITY;
