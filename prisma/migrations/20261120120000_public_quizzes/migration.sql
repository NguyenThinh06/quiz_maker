-- Older deployments may already have these fields from prisma db push.
-- Preserve those values while making clean installations match the schema.
ALTER TABLE "libraries" ADD COLUMN IF NOT EXISTS "is_public" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "libraries_is_public_idx" ON "libraries"("is_public");

ALTER TABLE "attempts" ALTER COLUMN "user_id" DROP NOT NULL;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "guest_name" TEXT;
