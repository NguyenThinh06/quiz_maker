import { getPageSession } from "@/lib/auth/page-session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata = {
  title: "Cài đặt - Quiz Maker",
  description: "Cài đặt giao diện, hồ sơ cá nhân và quản trị hệ thống.",
};

export default async function SettingsPage() {
  const session = await getPageSession("/settings");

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
