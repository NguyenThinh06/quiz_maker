-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "AttemptReviewStatus" AS ENUM ('VALID', 'SUSPICIOUS', 'INVALID', 'PENALIZED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "exams" ADD COLUMN IF NOT EXISTS "enable_tab_monitoring" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "exams" ADD COLUMN IF NOT EXISTS "max_tab_switches" INTEGER DEFAULT 0;

-- AlterTable
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "tab_switch_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "tab_switch_logs" JSONB;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "review_status" "AttemptReviewStatus" NOT NULL DEFAULT 'VALID';
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "penalty_points" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "original_score" DOUBLE PRECISION;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "review_note" TEXT;
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "reviewed_at" TIMESTAMP(3);
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "reviewed_by" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "attempts_review_status_idx" ON "attempts"("review_status");
