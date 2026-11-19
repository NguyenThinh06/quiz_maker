import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getQuizForTaking } from "@/services/quiz.service";
import { QuizTakeClient } from "@/components/quiz/quiz-take-client";

export const metadata = {
  title: "Làm bài kiểm tra - Quiz Maker",
  description: "Làm bài kiểm tra trắc nghiệm và đánh giá năng lực.",
};

export default async function QuizTakePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/quiz/take/${id}`);
  }

  let quizData = null;
  try {
    quizData = await getQuizForTaking(id, session.user.id);
  } catch {
    redirect("/dashboard");
  }

  if (!quizData || quizData.questions.length === 0) {
    redirect(`/library/${id}`);
  }

  return (
    <QuizTakeClient
      library={quizData.library}
      questions={quizData.questions}
      userEmail={session.user.email}
    />
  );
}
