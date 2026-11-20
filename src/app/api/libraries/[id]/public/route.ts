import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  toggleLibraryPublic,
  NotFoundError,
  ForbiddenError,
} from "@/services/library.service";
import { z } from "zod";

const toggleSchema = z.object({
  isPublic: z.boolean(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thay đổi trạng thái chia sẻ." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ. Cần truyền `isPublic` dạng boolean." },
        { status: 400 },
      );
    }

    const updated = await toggleLibraryPublic(
      id,
      session.user.id,
      parsed.data.isPublic,
    );

    return NextResponse.json({
      message: parsed.data.isPublic
        ? "Đã công khai đề thi thành công."
        : "Đã chuyển đề thi về chế độ riêng tư.",
      data: updated,
    });
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    const message =
      error instanceof Error ? error.message : "Lỗi cập nhật trạng thái.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
