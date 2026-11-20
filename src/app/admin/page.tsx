import { getPageSession } from "@/lib/auth/page-session";
import { redirect } from "next/navigation";
import { listAllUsers } from "@/services/admin.service";
import { AdminClient } from "@/components/admin/admin-client";

export const metadata = {
  title: "Quản trị hệ thống - Quiz Maker",
  description: "Trang quản trị người dùng và bảo mật hệ thống.",
};

export default async function AdminPage() {
  const session = await getPageSession("/admin");

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  let users: Awaited<ReturnType<typeof listAllUsers>> = [];
  try {
    users = await listAllUsers(session.user.id);
  } catch {
    redirect("/dashboard");
  }

  return <AdminClient initialUsers={users} currentUserId={session.user.id} />;
}
