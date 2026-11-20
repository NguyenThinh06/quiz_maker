import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { getExamsByLibraryId } from "@/services/exam.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem danh sách bài kiểm tra." },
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
    const exams = await getExamsByLibraryId(id, session.user.id);

    return NextResponse.json({
      data: exams,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
