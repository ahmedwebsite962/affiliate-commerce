-- CreateEnum
CREATE TYPE "LinkRequestStatus" AS ENUM ('pending', 'approved', 'rejected');

-- AlterTable
ALTER TABLE "affiliates" ALTER COLUMN "link_enabled" SET DEFAULT false;

-- CreateTable
CREATE TABLE "link_requests" (
    "id" UUID NOT NULL,
    "affiliate_id" UUID NOT NULL,
    "message" TEXT NOT NULL,
    "status" "LinkRequestStatus" NOT NULL DEFAULT 'pending',
    "admin_reply" TEXT,
    "decided_by_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "link_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "link_requests_affiliate_id_created_at_idx" ON "link_requests"("affiliate_id", "created_at");

-- CreateIndex
CREATE INDEX "link_requests_status_created_at_idx" ON "link_requests"("status", "created_at");

-- AddForeignKey
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_affiliate_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- One pending request per affiliate.
CREATE UNIQUE INDEX "link_requests_one_pending_per_affiliate"
  ON "link_requests"("affiliate_id")
  WHERE "status" = 'pending';

-- Message length; a rejection must carry a reply; a decision records when it happened.
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_message_len"
  CHECK (char_length("message") BETWEEN 5 AND 500);
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_reply_len"
  CHECK ("admin_reply" IS NULL OR char_length("admin_reply") <= 500);
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_rejection_has_reply"
  CHECK ("status" <> 'rejected' OR char_length(coalesce("admin_reply", '')) >= 3);
ALTER TABLE "link_requests" ADD CONSTRAINT "link_requests_decided_at"
  CHECK (("status" = 'pending') = ("decided_at" IS NULL));

ALTER TABLE "link_requests" ENABLE ROW LEVEL SECURITY;
