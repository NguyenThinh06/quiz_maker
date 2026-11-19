import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getLibraries } from "@/services/library.service";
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

  const libraries = await getLibraries(session.user.id);

  return (
    <DashboardClient
      initialLibraries={libraries}
      userEmail={session.user.email}
    />
  );
}
