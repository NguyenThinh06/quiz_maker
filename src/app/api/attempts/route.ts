import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getUserAttemptHistory,
  deleteAttempts,
} from "@/services/results.service";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem lịch sử làm bài." },
        { status: 401 },
      );
    }

    const history = await getUserAttemptHistory(session.user.id);
    return NextResponse.json({ attempts: history });
  } catch {
    return NextResponse.json(
      { error: "Lỗi tải lịch sử làm bài." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện xóa." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const attemptIds = Array.isArray(body?.attemptIds) ? body.attemptIds : [];

    if (attemptIds.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất 1 bài làm để xóa." },
        { status: 400 },
      );
    }

    const result = await deleteAttempts(attemptIds, session.user.id);
    return NextResponse.json({ success: true, count: result.count });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Lỗi xóa lịch sử làm bài.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
