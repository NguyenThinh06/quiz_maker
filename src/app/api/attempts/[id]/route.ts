import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getAttemptDetails,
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
