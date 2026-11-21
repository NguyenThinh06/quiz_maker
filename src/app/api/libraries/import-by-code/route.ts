import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { importLibraryByCode } from "@/services/library.service";

const importByCodeSchema = z.object({
  code: z.string().trim().min(1, "Vui lòng nhập mã kho đề hoặc bài kiểm tra."),
  customName: z
    .string()
    .trim()
    .max(100, "Tên bộ đề tối đa 100 ký tự.")
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để lưu kho đề về tài khoản của bạn." },
        { status: 401 },
      );
    }

    if (session.user.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = importByCodeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dữ liệu nhập mã kho đề không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const cloned = await importLibraryByCode(
      parsed.data.code,
      session.user.id,
      parsed.data.customName,
    );

    return NextResponse.json(
      {
        message: "Đã lấy kho đề về thư viện cá nhân thành công!",
        data: cloned,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
