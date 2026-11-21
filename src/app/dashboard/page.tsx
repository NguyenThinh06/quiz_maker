import { getPageSession } from "@/lib/auth/page-session";
import { prisma } from "@/lib/db/prisma";
import { getLibraries } from "@/services/library.service";
import { getSourcesByUser } from "@/services/source.service";
import { getUserAttemptHistory } from "@/services/results.service";
import { getExamsByUser } from "@/services/exam.service";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata = {
  title: "Dashboard - Quiz Maker",
  description:
    "Quản lý danh sách thư viện câu hỏi, tài liệu và lịch sử làm bài.",
};

export default async function DashboardPage() {
  const session = await getPageSession("/dashboard");

  if (!session?.user?.id) {
    return (
      <DashboardClient
        initialLibraries={[]}
        initialSources={[]}
        availableSources={[]}
        initialAttempts={[]}
        initialExams={[]}
        userEmail={null}
        userProfile={null}
        isLoggedIn={false}
      />
    );
  }

  const [libraries, sources, attempts, exams, userProfile] = await Promise.all([
    getLibraries(session.user.id),
    getSourcesByUser(session.user.id),
    getUserAttemptHistory(session.user.id),
    getExamsByUser(session.user.id),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            libraries: true,
            attempts: true,
            sources: true,
            exams: true,
          },
        },
      },
    }),
  ]);

  const completedSources = sources.filter((s) => s.status === "COMPLETED");

  return (
    <DashboardClient
      initialLibraries={libraries}
      initialSources={sources}
      availableSources={completedSources}
      initialAttempts={attempts}
      initialExams={exams}
      userEmail={session.user.email}
      userProfile={userProfile}
      isLoggedIn={true}
    />
  );
}
