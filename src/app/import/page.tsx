import { getPageSession } from "@/lib/auth/page-session";
import { redirect } from "next/navigation";
import { getSourcesByUser } from "@/services/source.service";
import { ImportClient } from "@/components/import/import-client";

export const metadata = {
  title: "Tải tài liệu - Quiz Maker",
  description: "Nhập tài liệu Excel, CSV hoặc JSON để tạo bài kiểm tra.",
};

export default async function ImportPage() {
  const session = await getPageSession("/import");

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/import");
  }

  const sources = await getSourcesByUser(session.user.id);

  return <ImportClient initialSources={sources} />;
}
