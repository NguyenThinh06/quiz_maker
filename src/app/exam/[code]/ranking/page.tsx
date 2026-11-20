import { notFound } from "next/navigation";
import { getExamRanking } from "@/services/exam.service";
import { getPageSession } from "@/lib/auth/page-session";
import { ExamRankingClient } from "@/components/exam/exam-ranking-client";

interface RankingPageProps {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: RankingPageProps) {
  const { code } = await params;
  try {
    const data = await getExamRanking(code);
    return {
      title: `Bảng xếp hạng: ${data.exam.title} - Quiz Maker`,
      description: `Bảng xếp hạng thành tích bài kiểm tra ${data.exam.title}`,
    };
  } catch {
    return {
      title: "Bảng xếp hạng - Quiz Maker",
    };
  }
}

export default async function ExamRankingPage({ params }: RankingPageProps) {
  const { code } = await params;

  let rankingData = null;
  try {
    rankingData = await getExamRanking(code);
  } catch {
    notFound();
  }

  const session = await getPageSession(`/exam/${code}/ranking`);
  const currentUserId = session?.user?.id ?? null;
  const isCreator =
    !!currentUserId && currentUserId === rankingData.exam.creatorId;

  return (
    <ExamRankingClient
      initialData={rankingData}
      currentUserId={currentUserId}
      isCreator={isCreator}
    />
  );
}
