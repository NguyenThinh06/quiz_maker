import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getUserAttemptHistory } from "@/services/results.service";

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
