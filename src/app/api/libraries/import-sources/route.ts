import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { createLibraryFromMultipleSources } from "@/services/ocr.service";
import { z } from "zod";

const importSourcesSchema = z.object({
  name: z.string().trim().min(1, "Tên thư viện không được để trống"),
  topic: z.string().trim().optional(),
  isPublic: z.boolean().optional(),
  sourceIds: z
    .array(z.string().min(1))
    .min(1, "Vui lòng chọn ít nhất 1 tài liệu"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện thao tác." },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = importSourcesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const library = await createLibraryFromMultipleSources(
      parsed.data.sourceIds,
      session.user.id,
      parsed.data.name,
      parsed.data.topic,
      parsed.data.isPublic ?? false,
    );

    return NextResponse.json({ success: true, data: library }, { status: 201 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Lỗi tạo thư viện từ tài liệu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
