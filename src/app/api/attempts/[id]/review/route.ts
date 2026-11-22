import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { reviewAttemptSchema } from "@/lib/validations/exam";
import { reviewExamAttempt } from "@/services/exam.service";

export async function PATCH(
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
        { error: "Vui lòng đăng nhập để thực hiện quyền giáo viên." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = reviewAttemptSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dữ liệu xét duyệt không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const updated = await reviewExamAttempt(id, session.user.id, parsed.data);

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
