-- AlterTable
ALTER TABLE "libraries" ADD COLUMN IF NOT EXISTS "share_code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "libraries_share_code_key" ON "libraries"("share_code");
CREATE INDEX IF NOT EXISTS "libraries_share_code_idx" ON "libraries"("share_code");
