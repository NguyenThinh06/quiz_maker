import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getAttemptDetails,
  deleteAttempt,
  NotFoundError,
  ForbiddenError,
} from "@/services/results.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem kết quả." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const result = await getAttemptDetails(id, session.user.id);

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Lỗi tải kết quả bài làm." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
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
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Lỗi xóa kết quả bài làm." },
      { status: 500 },
    );
  }
}
