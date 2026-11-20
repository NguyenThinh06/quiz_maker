import { z } from "zod";
import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getUserAttemptHistory,
  deleteAttempts,
} from "@/services/results.service";

export async function GET() {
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
        { error: "Vui lòng đăng nhập để xem lịch sử làm bài." },
        { status: 401 },
      );
    }

    const history = await getUserAttemptHistory(session.user.id);
    return NextResponse.json({ attempts: history });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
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

    const body = await request.json();
    const { attemptIds } = z
      .object({
        attemptIds: z.array(z.string().trim().min(1)).min(1).max(2000),
      })
      .parse(body);

    const result = await deleteAttempts(attemptIds, session.user.id);
    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
