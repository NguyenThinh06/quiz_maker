import { auth } from "@/lib/auth/auth";
import { redirect, notFound } from "next/navigation";
import { getLibraryById } from "@/services/library.service";
import { getQuestionsByLibrary } from "@/services/question.service";
import { QuestionManagerClient } from "@/components/library/question-manager-client";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

interface LibraryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: LibraryPageProps) {
  const { id } = await params;
  return {
    title: `Thư viện ${id} - Quiz Maker`,
  };
}

export default async function LibraryDetailPage({ params }: LibraryPageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    const { id } = await params;
    redirect(`/login?callbackUrl=/library/${id}`);
  }

  const { id } = await params;

  let library;
  let questions;

  try {
    library = await getLibraryById(id, session.user.id);
    questions = await getQuestionsByLibrary(id, session.user.id);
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
      }}
      initialQuestions={questions}
    />
  );
}
