import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getAttemptDetails, deleteAttempt } from "@/services/results.service";

export async function GET(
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
    const { id } = await context.params;
    const result = await getAttemptDetails(id, session?.user?.id);

    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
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
        { error: "Vui lòng đăng nhập để thực hiện xóa." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    await deleteAttempt(id, session.user.id);

    return NextResponse.json({
      success: true,
      message: "Đã xóa bài làm thành công.",
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
