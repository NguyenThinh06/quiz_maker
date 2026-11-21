-- AlterTable
ALTER TABLE "exams" ADD COLUMN "show_results_mode" TEXT NOT NULL DEFAULT 'FULL',
ADD COLUMN "max_attempts" INTEGER DEFAULT 0,
ADD COLUMN "access_code" TEXT,
ADD COLUMN "show_ranking" BOOLEAN NOT NULL DEFAULT true;
