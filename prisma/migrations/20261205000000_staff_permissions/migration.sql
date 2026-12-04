-- Staff permissions + account disable switch (owner-managed team).
CREATE TYPE "StaffPermission" AS ENUM ('affiliates_view', 'affiliates_manage', 'orders_view', 'orders_link', 'whatsapp_manage', 'products_view', 'products_sync');

ALTER TABLE "users"
  ADD COLUMN "permissions" "StaffPermission"[] NOT NULL DEFAULT ARRAY[]::"StaffPermission"[],
  ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- Existing staff keep what they could do before (everything except owner-only areas).
UPDATE "users"
SET "permissions" = ARRAY['affiliates_view', 'affiliates_manage', 'orders_view', 'orders_link', 'whatsapp_manage', 'products_view', 'products_sync']::"StaffPermission"[]
WHERE "role" = 'staff';
