-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('owner', 'staff', 'affiliate');

-- CreateEnum
CREATE TYPE "AffiliateStatus" AS ENUM ('pending', 'active', 'rejected', 'suspended');

-- CreateEnum
CREATE TYPE "PayoutMethodType" AS ENUM ('vodafone_cash', 'instapay', 'bank_account');

-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('direct', 'link', 'whatsapp', 'manual_link');

-- CreateEnum
CREATE TYPE "OrderStage" AS ENUM ('new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled', 'refused', 'returned');

-- CreateEnum
CREATE TYPE "CommissionStatus" AS ENUM ('pending', 'holding', 'approved', 'cancelled', 'reversed');

-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('commission_approved', 'payout_hold', 'payout_released', 'commission_reversed', 'adjustment');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('requested', 'under_review', 'paid', 'rejected');

-- CreateEnum
CREATE TYPE "WhatsappRequestStatus" AS ENUM ('awaiting_details', 'created', 'cancelled');

-- CreateEnum
CREATE TYPE "WebhookEventStatus" AS ENUM ('received', 'processed', 'failed', 'ignored');

-- CreateEnum
CREATE TYPE "FraudFlag" AS ENUM ('self_purchase', 'duplicate_phone_same_day');

-- CreateEnum
CREATE TYPE "SyncRunStatus" AS ENUM ('running', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL DEFAULT 'affiliate',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliates" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "status" "AffiliateStatus" NOT NULL DEFAULT 'pending',
    "link_enabled" BOOLEAN NOT NULL DEFAULT true,
    "phone" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "admin_notes" TEXT,
    "rejection_reason" TEXT,
    "approved_at" TIMESTAMPTZ(3),
    "approved_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "affiliates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_methods" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "type" "PayoutMethodType" NOT NULL,
    "account_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "bank_name" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payout_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "eo_product_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sku" TEXT,
    "price" INTEGER NOT NULL,
    "sale_price" INTEGER,
    "meta_description" TEXT,
    "thumb" TEXT,
    "images" TEXT[],
    "position" INTEGER NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "track_stock" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_synced_at" TIMESTAMPTZ(3),
    "eo_updated_at" TIMESTAMPTZ(3),
    "details_synced_at" TIMESTAMPTZ(3),
    "raw" JSONB,
    "commission_rate_bp" INTEGER,
    "affiliate_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "eo_category_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "thumb" TEXT,
    "parent_id" UUID,
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_synced_at" TIMESTAMPTZ(3),
    "show_in_store" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_categories" (
    "product_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("product_id","category_id")
);

-- CreateTable
CREATE TABLE "sync_runs" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "status" "SyncRunStatus" NOT NULL DEFAULT 'running',
    "stats" JSONB,
    "error" TEXT,
    "actor_id" UUID,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),

    CONSTRAINT "sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "eo_variant_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "props" JSONB NOT NULL DEFAULT '[]',
    "price" INTEGER NOT NULL,
    "sale_price" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_rate_history" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "old_rate_bp" INTEGER,
    "new_rate_bp" INTEGER,
    "changed_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commission_rate_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_products" (
    "affiliate_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_products_pkey" PRIMARY KEY ("affiliate_id","product_id")
);

-- CreateTable
CREATE TABLE "clicks" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "product_id" UUID,
    "visitor_id" TEXT NOT NULL,
    "ip_hash" TEXT NOT NULL,
    "user_agent" TEXT,
    "referer" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "eo_order_id" TEXT NOT NULL,
    "eo_order_number" TEXT,
    "affiliate_id" UUID,
    "source" "OrderSource" NOT NULL,
    "click_id" UUID,
    "whatsapp_request_id" UUID,
    "eo_status" TEXT NOT NULL,
    "stage" "OrderStage" NOT NULL DEFAULT 'new',
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_phone_alt" TEXT,
    "governorate" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "note" TEXT,
    "payment_method" TEXT NOT NULL DEFAULT 'cod',
    "subtotal" INTEGER NOT NULL,
    "shipping_cost" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "fraud_flags" "FraudFlag"[] DEFAULT ARRAY[]::"FraudFlag"[],
    "shipped_at" TIMESTAMPTZ(3),
    "delivered_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "last_synced_at" TIMESTAMPTZ(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID,
    "variant_id" UUID,
    "eo_product_id" TEXT NOT NULL,
    "eo_variant_id" TEXT,
    "product_name" TEXT NOT NULL,
    "variant_label" TEXT,
    "sku" TEXT,
    "qty" INTEGER NOT NULL,
    "store_unit_price" INTEGER NOT NULL,
    "affiliate_unit_price" INTEGER NOT NULL,
    "commission_rate_snapshot" INTEGER NOT NULL DEFAULT 0,
    "commission_amount" INTEGER NOT NULL DEFAULT 0,
    "markup_amount" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commissions" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "markup_amount" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "CommissionStatus" NOT NULL DEFAULT 'pending',
    "eligible_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "approved_by_id" UUID,
    "cancelled_at" TIMESTAMPTZ(3),
    "reversed_at" TIMESTAMPTZ(3),
    "status_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "type" "LedgerEntryType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "commission_id" UUID,
    "payout_request_id" UUID,
    "reason" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_requests" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" "PayoutMethodType" NOT NULL,
    "method_snapshot" JSONB NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'requested',
    "transfer_ref" TEXT,
    "receipt_path" TEXT,
    "rejection_reason" TEXT,
    "reviewed_by_id" UUID,
    "paid_by_id" UUID,
    "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "rejected_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payout_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_requests" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID,
    "status" "WhatsappRequestStatus" NOT NULL DEFAULT 'awaiting_details',
    "handled_by_id" UUID,
    "cancel_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "whatsapp_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" UUID NOT NULL,
    "dedupe_key" TEXT NOT NULL,
    "event_type" TEXT,
    "eo_order_id" TEXT,
    "payload" JSONB NOT NULL,
    "status" "WebhookEventStatus" NOT NULL DEFAULT 'received',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(3),

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "affiliate_links_enabled" BOOLEAN NOT NULL DEFAULT true,
    "ref_cookie_days" INTEGER NOT NULL DEFAULT 30,
    "return_window_days" INTEGER NOT NULL DEFAULT 14,
    "min_payout" INTEGER NOT NULL DEFAULT 100000,
    "max_markup_bp" INTEGER,
    "owner_whatsapp" TEXT,
    "fraud_delivery_rate_bp" INTEGER NOT NULL DEFAULT 5000,
    "fraud_min_orders" INTEGER NOT NULL DEFAULT 20,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "status_mappings" (
    "eo_status" TEXT NOT NULL,
    "stage" "OrderStage" NOT NULL,
    "label" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "status_mappings_pkey" PRIMARY KEY ("eo_status")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "affiliates_user_id_key" ON "affiliates"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "affiliates_code_key" ON "affiliates"("code");

-- CreateIndex
CREATE INDEX "affiliates_status_idx" ON "affiliates"("status");

-- CreateIndex
CREATE INDEX "payout_methods_affiliate_id_idx" ON "payout_methods"("affiliate_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_eo_product_id_key" ON "products"("eo_product_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_is_active_affiliate_enabled_idx" ON "products"("is_active", "affiliate_enabled");

-- CreateIndex
CREATE INDEX "products_is_active_position_idx" ON "products"("is_active", "position");

-- CreateIndex
CREATE UNIQUE INDEX "categories_eo_category_id_key" ON "categories"("eo_category_id");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_parent_id_idx" ON "categories"("parent_id");

-- CreateIndex
CREATE INDEX "product_categories_category_id_idx" ON "product_categories"("category_id");

-- CreateIndex
CREATE INDEX "sync_runs_kind_started_at_idx" ON "sync_runs"("kind", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_eo_variant_id_key" ON "product_variants"("eo_variant_id");

-- CreateIndex
CREATE INDEX "product_variants_product_id_idx" ON "product_variants"("product_id");

-- CreateIndex
CREATE INDEX "commission_rate_history_product_id_created_at_idx" ON "commission_rate_history"("product_id", "created_at");

-- CreateIndex
CREATE INDEX "clicks_affiliate_id_created_at_idx" ON "clicks"("affiliate_id", "created_at");

-- CreateIndex
CREATE INDEX "clicks_product_id_created_at_idx" ON "clicks"("product_id", "created_at");

-- CreateIndex
CREATE INDEX "clicks_ip_hash_created_at_idx" ON "clicks"("ip_hash", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_eo_order_id_key" ON "orders"("eo_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_whatsapp_request_id_key" ON "orders"("whatsapp_request_id");

-- CreateIndex
CREATE INDEX "orders_affiliate_id_created_at_idx" ON "orders"("affiliate_id", "created_at");

-- CreateIndex
CREATE INDEX "orders_stage_idx" ON "orders"("stage");

-- CreateIndex
CREATE INDEX "orders_customer_phone_created_at_idx" ON "orders"("customer_phone", "created_at");

-- CreateIndex
CREATE INDEX "orders_source_created_at_idx" ON "orders"("source", "created_at");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "commissions_order_id_key" ON "commissions"("order_id");

-- CreateIndex
CREATE INDEX "commissions_affiliate_id_status_idx" ON "commissions"("affiliate_id", "status");

-- CreateIndex
CREATE INDEX "commissions_status_eligible_at_idx" ON "commissions"("status", "eligible_at");

-- CreateIndex
CREATE INDEX "ledger_entries_affiliate_id_created_at_idx" ON "ledger_entries"("affiliate_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_commission_id_type_key" ON "ledger_entries"("commission_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_payout_request_id_type_key" ON "ledger_entries"("payout_request_id", "type");

-- CreateIndex
CREATE INDEX "payout_requests_affiliate_id_requested_at_idx" ON "payout_requests"("affiliate_id", "requested_at");

-- CreateIndex
CREATE INDEX "payout_requests_status_idx" ON "payout_requests"("status");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_requests_number_key" ON "whatsapp_requests"("number");

-- CreateIndex
CREATE INDEX "whatsapp_requests_affiliate_id_created_at_idx" ON "whatsapp_requests"("affiliate_id", "created_at");

-- CreateIndex
CREATE INDEX "whatsapp_requests_status_created_at_idx" ON "whatsapp_requests"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_dedupe_key_key" ON "webhook_events"("dedupe_key");

-- CreateIndex
CREATE INDEX "webhook_events_status_received_at_idx" ON "webhook_events"("status", "received_at");

-- CreateIndex
CREATE INDEX "webhook_events_eo_order_id_idx" ON "webhook_events"("eo_order_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "affiliates" ADD CONSTRAINT "affiliates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliates" ADD CONSTRAINT "affiliates_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_methods" ADD CONSTRAINT "payout_methods_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_rate_history" ADD CONSTRAINT "commission_rate_history_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_rate_history" ADD CONSTRAINT "commission_rate_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_products" ADD CONSTRAINT "affiliate_products_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_products" ADD CONSTRAINT "affiliate_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clicks" ADD CONSTRAINT "clicks_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clicks" ADD CONSTRAINT "clicks_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_click_id_fkey" FOREIGN KEY ("click_id") REFERENCES "clicks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_whatsapp_request_id_fkey" FOREIGN KEY ("whatsapp_request_id") REFERENCES "whatsapp_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "commissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_payout_request_id_fkey" FOREIGN KEY ("payout_request_id") REFERENCES "payout_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_paid_by_id_fkey" FOREIGN KEY ("paid_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_requests" ADD CONSTRAINT "whatsapp_requests_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_requests" ADD CONSTRAINT "whatsapp_requests_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_requests" ADD CONSTRAINT "whatsapp_requests_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_requests" ADD CONSTRAINT "whatsapp_requests_handled_by_id_fkey" FOREIGN KEY ("handled_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settings" ADD CONSTRAINT "settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ═══════════════════════════════════════════════════════════════════════════
-- DB-level guarantees (hand-written; Prisma cannot express these in schema)
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Settings: single row
ALTER TABLE "settings" ADD CONSTRAINT "settings_single_row" CHECK ("id" = 1);
ALTER TABLE "settings" ADD CONSTRAINT "settings_values_valid" CHECK (
  "ref_cookie_days" BETWEEN 1 AND 365
  AND "return_window_days" BETWEEN 0 AND 90
  AND "min_payout" >= 0
  AND ("max_markup_bp" IS NULL OR "max_markup_bp" >= 0)
  AND "fraud_delivery_rate_bp" BETWEEN 0 AND 10000
  AND "fraud_min_orders" >= 0
);

-- ── Affiliates
ALTER TABLE "affiliates" ADD CONSTRAINT "affiliates_code_format" CHECK ("code" ~ '^[A-Z0-9]{4,16}$');

-- ── Catalog
ALTER TABLE "products" ADD CONSTRAINT "products_amounts_non_negative" CHECK (
  "price" >= 0 AND ("sale_price" IS NULL OR "sale_price" >= 0)
);
ALTER TABLE "products" ADD CONSTRAINT "products_rate_range" CHECK (
  "commission_rate_bp" IS NULL OR "commission_rate_bp" BETWEEN 0 AND 10000
);
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_amounts_non_negative" CHECK (
  "price" >= 0 AND ("sale_price" IS NULL OR "sale_price" >= 0)
);
ALTER TABLE "commission_rate_history" ADD CONSTRAINT "rate_history_range" CHECK (
  ("old_rate_bp" IS NULL OR "old_rate_bp" BETWEEN 0 AND 10000)
  AND ("new_rate_bp" IS NULL OR "new_rate_bp" BETWEEN 0 AND 10000)
);

-- ── Orders
ALTER TABLE "orders" ADD CONSTRAINT "orders_amounts_non_negative" CHECK (
  "subtotal" >= 0 AND "shipping_cost" >= 0 AND "total" >= 0
);
-- An attributed order must have an affiliate; a direct order must not.
ALTER TABLE "orders" ADD CONSTRAINT "orders_source_affiliate_consistent" CHECK (
  ("source" = 'direct' AND "affiliate_id" IS NULL)
  OR ("source" <> 'direct' AND "affiliate_id" IS NOT NULL)
);

ALTER TABLE "order_items" ADD CONSTRAINT "order_items_qty_positive" CHECK ("qty" > 0);
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_amounts_valid" CHECK (
  "store_unit_price" >= 0
  AND "affiliate_unit_price" >= "store_unit_price"            -- never sell below store price
  AND "commission_rate_snapshot" BETWEEN 0 AND 10000
  AND "commission_amount" >= 0
  AND "markup_amount" = ("affiliate_unit_price" - "store_unit_price") * "qty"
);

-- ── Commissions
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_amounts_valid" CHECK (
  "commission_amount" >= 0 AND "markup_amount" >= 0
  AND "amount" = "commission_amount" + "markup_amount"
);
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_holding_has_eligible_at" CHECK (
  "status" <> 'holding' OR "eligible_at" IS NOT NULL
);

-- ── Ledger: sign per type, links per type
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_amount_sign" CHECK (
  ("type" = 'commission_approved' AND "amount" > 0 AND "commission_id" IS NOT NULL)
  OR ("type" = 'commission_reversed' AND "amount" < 0 AND "commission_id" IS NOT NULL)
  OR ("type" = 'payout_hold' AND "amount" < 0 AND "payout_request_id" IS NOT NULL)
  OR ("type" = 'payout_released' AND "amount" > 0 AND "payout_request_id" IS NOT NULL)
  OR ("type" = 'adjustment' AND "amount" <> 0 AND "reason" IS NOT NULL AND length(trim("reason")) > 0)
);

-- Ledger is append-only: block UPDATE and DELETE for every role.
CREATE OR REPLACE FUNCTION "ledger_entries_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is append-only (% blocked)', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ledger_entries_no_update_delete"
  BEFORE UPDATE OR DELETE ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION "ledger_entries_append_only"();

-- Audit log is append-only too.
CREATE TRIGGER "audit_logs_no_update_delete"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "ledger_entries_append_only"();

-- ── Payouts
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_paid_has_ref" CHECK (
  "status" <> 'paid' OR ("transfer_ref" IS NOT NULL AND "paid_at" IS NOT NULL)
);
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_rejected_has_reason" CHECK (
  "status" <> 'rejected' OR ("rejection_reason" IS NOT NULL AND "rejected_at" IS NOT NULL)
);
-- At most ONE open payout request per affiliate (prevents double requests).
CREATE UNIQUE INDEX "payout_requests_one_open_per_affiliate"
  ON "payout_requests" ("affiliate_id")
  WHERE "status" IN ('requested', 'under_review');

-- ── WhatsApp requests: wa refs start at 1001 so they look like real refs.
ALTER SEQUENCE "whatsapp_requests_number_seq" RESTART WITH 1001;

-- ═══════════════════════════════════════════════════════════════════════════
-- Row Level Security
-- All app data access goes through Prisma on the server (table owner, bypasses
-- RLS). Enabling RLS with NO policies denies every row to Supabase's `anon` and
-- `authenticated` roles, so the public Data API can never leak this data.
-- ═══════════════════════════════════════════════════════════════════════════
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "affiliates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payout_methods" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_variants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "commission_rate_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "affiliate_products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "clicks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "commissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ledger_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payout_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "whatsapp_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "webhook_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "status_mappings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sync_runs" ENABLE ROW LEVEL SECURITY;
