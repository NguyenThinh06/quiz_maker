import { notFound } from "next/navigation";
import { getPageSession } from "@/lib/auth/page-session";
import { getExamForTaking } from "@/services/exam.service";
import { ExamTakeClient } from "@/components/exam/exam-take-client";

interface ExamPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: ExamPageProps) {
  const { code } = await params;
  try {
    const exam = await getExamForTaking(code);
    return {
      title: `${exam.title} - Quiz Maker`,
      description: `Tham gia làm bài kiểm tra ${exam.title} trên Quiz Maker.`,
    };
  } catch {
    return {
      title: "Bài kiểm tra không tồn tại - Quiz Maker",
    };
  }
}

export default async function ExamPage({ params }: ExamPageProps) {
  const { code } = await params;
  const session = await getPageSession(`/exam/${code}`);

  let examData = null;
  try {
    examData = await getExamForTaking(code);
  } catch {
    notFound();
  }

  return (
    <ExamTakeClient
      exam={examData}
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
