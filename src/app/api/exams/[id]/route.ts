import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { deleteExam } from "@/services/exam.service";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện thao tác." },
        { status: 401 },
      );
    }

    if (session.user.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    await deleteExam(id, session.user.id);

    return NextResponse.json({
      message: "Đã xóa bài kiểm tra thành công.",
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
