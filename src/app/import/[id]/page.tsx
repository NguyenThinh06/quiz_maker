import { getPageSession } from "@/lib/auth/page-session";
import { redirect } from "next/navigation";
import { getSourceById } from "@/services/source.service";
import { SourcePreviewClient } from "@/components/import/source-preview-client";

export const metadata = {
  title: "Xem trước tài liệu - Quiz Maker",
  description:
    "Xem trước và chỉnh sửa nội dung tài liệu trước khi tạo bộ câu hỏi.",
};

export default async function SourcePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ auto?: string }>;
}) {
  const { id } = await params;
  const { auto } = await searchParams;
  const session = await getPageSession(`/import/${id}`);

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/import/${id}`);
  }

  let source = null;
  try {
    source = await getSourceById(id, session.user.id);
  } catch {
    redirect("/import");
  }

  if (!source) {
    redirect("/import");
  }

  return (
    <SourcePreviewClient initialSource={source} autoStart={auto === "1"} />
  );
}
