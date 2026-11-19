import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getSourcesByUser } from "@/services/source.service";
import { ImportClient } from "@/components/import/import-client";

export const metadata = {
  title: "Tải tài liệu - Quiz Maker",
  description:
    "Tải lên tài liệu PDF, hình ảnh hoặc tệp JSON để tạo bài kiểm tra.",
};

export default async function ImportPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/import");
  }

  const sources = await getSourcesByUser(session.user.id);

  return <ImportClient initialSources={sources} />;
}
