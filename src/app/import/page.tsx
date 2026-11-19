import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getSourcesByUser } from "@/services/source.service";
import { ImportClient } from "@/components/import/import-client";

export const metadata = {
  title: "Nhập tài liệu & OCR - Quiz Maker",
  description:
    "Tải lên tài liệu PDF hoặc hình ảnh để nhận dạng văn bản và tạo bài kiểm tra.",
};

export default async function ImportPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/import");
  }

  const sources = await getSourcesByUser(session.user.id);

  return <ImportClient initialSources={sources} />;
}
