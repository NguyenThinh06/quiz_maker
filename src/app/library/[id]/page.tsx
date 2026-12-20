import { cache } from "react";
import { getPageSession } from "@/lib/auth/page-session";
import { redirect, notFound } from "next/navigation";
import {
  getLibraryForEditing,
  NotFoundError,
  ForbiddenError,
} from "@/services/library.service";
import { getExamsByLibraryId } from "@/services/exam.service";
import { QuestionManagerClient } from "@/components/library/question-manager-client";
import type { ExamItem } from "@/components/exam/library-exams-list";

const getCachedLibraryForEditing = cache(async (id: string, userId: string) =>
  getLibraryForEditing(id, userId),
);

interface LibraryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: LibraryPageProps) {
  const { id } = await params;
  const session = await getPageSession(`/library/${id}`);
  if (!session?.user?.id) {
    return {
      title: "Thư viện câu hỏi - Quiz Maker",
    };
  }
  try {
    const library = await getCachedLibraryForEditing(id, session.user.id);
    return {
      title: `${library.name} - Quiz Maker`,
      description:
        library.description ||
        `Quản lý bộ câu hỏi ${library.name} trên Quiz Maker.`,
    };
  } catch {
    return {
      title: "Thư viện câu hỏi - Quiz Maker",
    };
  }
}

export default async function LibraryDetailPage({ params }: LibraryPageProps) {
  const { id } = await params;
  const session = await getPageSession(`/library/${id}`);

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/library/${id}`);
  }

  let library;
  let exams: ExamItem[] = [];

  try {
    const [libData, examData] = await Promise.all([
      getCachedLibraryForEditing(id, session.user.id),
      getExamsByLibraryId(id, session.user.id).catch(() => []),
    ]);
    library = libData;
    exams = examData as unknown as ExamItem[];
  } catch (err) {
    if (err instanceof NotFoundError) {
      notFound();
    }
    if (err instanceof ForbiddenError) {
      redirect("/dashboard");
    }
    throw err;
  }

  return (
    <QuestionManagerClient
      library={{
        id: library.id,
        name: library.name,
        topic: library.topic,
        description: library.description,
        isPublic: library.isPublic,
        shareCode: library.shareCode,
      }}
      initialQuestions={library.questions}
      initialExams={exams}
    />
  );
}
