import { notFound, redirect } from "next/navigation";
import { getPageSession } from "@/lib/auth/page-session";
import { getExamForEditing } from "@/services/exam.service";
import { NotFoundError, ForbiddenError } from "@/lib/errors";
import { ExamQuestionsPageClient } from "@/components/exam/exam-questions-page-client";

interface EditExamPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: EditExamPageProps) {
  const { code } = await params;
  return {
    title: `Sửa câu hỏi bài kiểm tra #${code} - Quiz Maker`,
    description: "Quản lý và chỉnh sửa danh sách câu hỏi trong bài kiểm tra.",
  };
}

export default async function EditExamPage({ params }: EditExamPageProps) {
  const { code } = await params;
  const session = await getPageSession(`/exam/${code}/edit`);

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/exam/${code}/edit`);
  }

  let examData = null;
  try {
    examData = await getExamForEditing(code, session.user.id);
  } catch (err: unknown) {
    if (err instanceof NotFoundError) {
      notFound();
    }
    if (err instanceof ForbiddenError) {
      redirect("/dashboard");
    }
    notFound();
  }

  return (
    <ExamQuestionsPageClient
      initialExam={{
        id: examData.id,
        shareCode: examData.shareCode,
        title: examData.title,
        description: examData.description,
        questionCount: examData.questionCount,
        questionIds: examData.questionIds,
        timeLimitMinutes: examData.timeLimitMinutes,
        shuffleQuestions: examData.shuffleQuestions,
        shuffleOptions: examData.shuffleOptions,
        showResultsMode: examData.showResultsMode,
        maxAttempts: examData.maxAttempts,
        accessCode: examData.accessCode,
        showRanking: examData.showRanking,
        allowRetake: examData.allowRetake,
        isActive: examData.isActive,
        library: {
          id: examData.library.id,
          name: examData.library.name,
          topic: examData.library.topic,
          questions: examData.library.questions.map((q) => ({
            id: q.id,
            libraryId: q.libraryId,
            text: q.text,
            imageUrl: q.imageUrl,
            type: q.type,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            points: q.points,
            orderIndex: q.orderIndex,
          })),
        },
      }}
    />
  );
}
