import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { toggleLibraryPublic } from "@/services/library.service";
import { z } from "zod";

const toggleSchema = z
  .object({
    isPublic: z.boolean().optional(),
    shareMode: z.enum(["PUBLIC", "CODE", "PRIVATE"]).optional(),
  })
  .refine(
    (data) => data.isPublic !== undefined || data.shareMode !== undefined,
    {
      message: "Cần truyền `isPublic` hoặc `shareMode`.",
    },
  );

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
        {
          error:
            "Dữ liệu không hợp lệ. Cần truyền `isPublic` hoặc `shareMode`.",
        },
        { status: 400 },
      );
    }

    const shareMode = parsed.data.shareMode;
    const isPublic = parsed.data.isPublic ?? shareMode === "PUBLIC";

    const updated = await toggleLibraryPublic(
      id,
      session.user.id,
      isPublic,
      shareMode,
    );

    let message = "Cập nhật trạng thái chia sẻ thành công.";
    if (shareMode === "CODE") {
      message = `Đã tạo mã chia sẻ: ${updated.shareCode}. Người khác có thể dùng mã này để lấy kho đề.`;
    } else if (shareMode === "PUBLIC" || (isPublic && !shareMode)) {
      message =
        "Đã công khai kho đề thành công. Mọi người đều có thể xem trên Khám phá.";
    } else if (shareMode === "PRIVATE" || (!isPublic && !shareMode)) {
      message = "Đã chuyển kho đề về chế độ riêng tư.";
    }

    return NextResponse.json({
      message,
      data: updated,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
