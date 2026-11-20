-- CreateTable
CREATE TABLE IF NOT EXISTS "exams" (
    "id" TEXT NOT NULL,
    "library_id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "question_count" INTEGER NOT NULL DEFAULT 10,
    "question_ids" JSONB,
    "time_limit_minutes" INTEGER NOT NULL DEFAULT 15,
    "shuffle_questions" BOOLEAN NOT NULL DEFAULT true,
    "shuffle_options" BOOLEAN NOT NULL DEFAULT false,
    "share_code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "attempts" ADD COLUMN IF NOT EXISTS "exam_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "exams_share_code_key" ON "exams"("share_code");
CREATE INDEX IF NOT EXISTS "exams_library_id_idx" ON "exams"("library_id");
CREATE INDEX IF NOT EXISTS "exams_creator_id_idx" ON "exams"("creator_id");
CREATE INDEX IF NOT EXISTS "exams_share_code_idx" ON "exams"("share_code");
CREATE INDEX IF NOT EXISTS "attempts_exam_id_idx" ON "attempts"("exam_id");

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exams_library_id_fkey') THEN
        ALTER TABLE "exams" ADD CONSTRAINT "exams_library_id_fkey" FOREIGN KEY ("library_id") REFERENCES "libraries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exams_creator_id_fkey') THEN
        ALTER TABLE "exams" ADD CONSTRAINT "exams_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'attempts_exam_id_fkey') THEN
        ALTER TABLE "attempts" ADD CONSTRAINT "attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
