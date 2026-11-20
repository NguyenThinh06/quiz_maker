import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getAttemptDetails } from "@/services/results.service";
import { QuizResultsClient } from "@/components/quiz/quiz-results-client";

export const metadata = {
  title: "Kết quả bài làm - Quiz Maker",
  description: "Bảng điểm và giải thích chi tiết câu trả lời.",
};

export default async function QuizResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  let result = null;
  try {
    result = await getAttemptDetails(id, session?.user?.id);
  } catch {
    if (!session?.user?.id) {
      redirect(`/login?callbackUrl=/quiz/results/${id}`);
    }
    redirect("/dashboard");
  }

  if (!result) {
    redirect("/dashboard");
  }

  return <QuizResultsClient result={result} isLoggedIn={!!session?.user?.id} />;
}
