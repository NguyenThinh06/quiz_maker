import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getLibraries } from "@/services/library.service";
import { getSourcesByUser } from "@/services/source.service";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata = {
  title: "Dashboard - Quiz Maker",
  description: "Quản lý danh sách thư viện câu hỏi và bài kiểm tra.",
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const [libraries, sources] = await Promise.all([
    getLibraries(session.user.id),
    getSourcesByUser(session.user.id),
  ]);

  const completedSources = sources.filter((s) => s.status === "COMPLETED");

  return (
    <DashboardClient
      initialLibraries={libraries}
      availableSources={completedSources}
      userEmail={session.user.email}
    />
  );
}
