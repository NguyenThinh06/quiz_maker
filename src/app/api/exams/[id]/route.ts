import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import {
  deleteExam,
  getExamByIdForEditing,
  updateExam,
} from "@/services/exam.service";
import { updateExamSchema } from "@/lib/validations/exam";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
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
    const exam = await getExamByIdForEditing(id, session.user.id);

    return NextResponse.json({
      data: exam,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteParams) {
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
    const body = await request.json();
    const parsed = updateExamSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dữ liệu không hợp lệ.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const updated = await updateExam(id, session.user.id, parsed.data);

    return NextResponse.json({
      data: updated,
      message: "Cập nhật bài kiểm tra thành công.",
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteParams) {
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
