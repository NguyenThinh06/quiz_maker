import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata = {
  title: "Cài đặt tài khoản - Quiz Maker",
  description: "Quản lý hồ sơ người dùng và cài đặt tài khoản.",
};

export default async function SettingsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/settings");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          libraries: true,
          attempts: true,
          sources: true,
        },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  return <SettingsClient user={user} />;
}
