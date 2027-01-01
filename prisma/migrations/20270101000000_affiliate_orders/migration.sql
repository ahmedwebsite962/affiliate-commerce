-- Third selling method: the affiliate places the customer's order directly from the catalog.
ALTER TYPE "OrderSource" ADD VALUE 'affiliate_order';

-- The owner can switch each selling method on or off (links already have affiliate_links_enabled).
ALTER TABLE "settings" ADD COLUMN "affiliate_whatsapp_enabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "settings" ADD COLUMN "affiliate_direct_orders_enabled" BOOLEAN NOT NULL DEFAULT true;
