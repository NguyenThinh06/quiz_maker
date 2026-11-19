import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getSourceById } from "@/services/source.service";
import { OcrPreviewClient } from "@/components/ocr/ocr-preview-client";

export const metadata = {
  title: "Xem trước tài liệu - Quiz Maker",
  description:
    "Xem trước và chỉnh sửa nội dung tài liệu trước khi tạo bộ câu hỏi.",
};

export default async function OcrPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/ocr/preview/${id}`);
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

  return <OcrPreviewClient initialSource={source} />;
}
