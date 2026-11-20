import { notFound } from "next/navigation";
import { getExamRanking } from "@/services/exam.service";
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

  return <ExamRankingClient initialData={rankingData} />;
}
