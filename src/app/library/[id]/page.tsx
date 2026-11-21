import { getPageSession } from "@/lib/auth/page-session";
import { redirect, notFound } from "next/navigation";
import { getLibraryForEditing } from "@/services/library.service";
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
  const { id } = await params;
  const session = await getPageSession(`/library/${id}`);

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/library/${id}`);
  }

  let library;
  let questions;

  try {
    library = await getLibraryForEditing(id, session.user.id);
    questions = library.questions;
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
      initialQuestions={questions}
    />
  );
}
