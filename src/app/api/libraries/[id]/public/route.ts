import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { toggleLibraryPublic } from "@/services/library.service";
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
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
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
  } catch (error) {
    return apiErrorResponse(error);
  }
}
