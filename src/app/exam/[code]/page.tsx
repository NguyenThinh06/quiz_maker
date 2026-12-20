import { cache } from "react";
import { notFound } from "next/navigation";
import { getPageSession } from "@/lib/auth/page-session";
import { getExamForTaking } from "@/services/exam.service";
import { ExamTakeClient } from "@/components/exam/exam-take-client";

const getCachedExam = cache(async (code: string) => getExamForTaking(code));

interface ExamPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: ExamPageProps) {
  const { code } = await params;
  try {
    const exam = await getCachedExam(code);
    const timeLabel =
      exam.timeLimitMinutes > 0
        ? `${exam.timeLimitMinutes} phút`
        : "không giới hạn thời gian";
    const description = `Tham gia làm bài kiểm tra "${exam.title}" (${exam.questionCount} câu hỏi, ${timeLabel}) trên Quiz Maker.`;
    return {
      title: `${exam.title} - Quiz Maker`,
      description,
      openGraph: {
        title: `${exam.title} - Quiz Maker`,
        description,
        type: "website",
      },
    };
  } catch {
    return {
      title: "Bài kiểm tra không tồn tại - Quiz Maker",
    };
  }
}

export default async function ExamPage({ params }: ExamPageProps) {
  const { code } = await params;

  const [session, examResult] = await Promise.all([
    getPageSession(`/exam/${code}`),
    getCachedExam(code).catch(() => null),
  ]);

  if (!examResult) {
    notFound();
  }

  return (
    <ExamTakeClient
      exam={examResult}
      user={
        session?.user
          ? {
              id: session.user.id,
              name: session.user.name || null,
              username: session.user.username || null,
              email: session.user.email || null,
            }
          : null
      }
    />
  );
}
