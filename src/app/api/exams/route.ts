import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { createExamSchema } from "@/lib/validations/exam";
import { createExam, getExamsByUser } from "@/services/exam.service";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem danh sách bài kiểm tra." },
        { status: 401 },
      );
    }

    const exams = await getExamsByUser(session.user.id);
    return NextResponse.json({ exams }, { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để tạo bài kiểm tra." },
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
    const parsed = createExamSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dữ liệu tạo bài kiểm tra không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const exam = await createExam(session.user.id, parsed.data);

    return NextResponse.json(
      {
        message: "Tạo bài kiểm tra thành công.",
        exam,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
