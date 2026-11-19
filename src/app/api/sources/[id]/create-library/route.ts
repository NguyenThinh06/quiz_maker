import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  createLibraryFromOcr,
  NotFoundError,
  ForbiddenError,
} from "@/services/ocr.service";
import { z } from "zod";

const createLibraryFromOcrSchema = z.object({
  name: z.string().trim().min(1, "Tên thư viện không được để trống"),
  topic: z.string().trim().optional(),
  customText: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = createLibraryFromOcrSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const library = await createLibraryFromOcr(
      id,
      session.user.id,
      parsed.data.name,
      parsed.data.topic,
      parsed.data.customText,
    );

    return NextResponse.json(
      {
        message: "Tạo bài kiểm tra thành công.",
        library,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    const message =
      error instanceof Error ? error.message : "Lỗi tạo bài kiểm tra từ OCR.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
