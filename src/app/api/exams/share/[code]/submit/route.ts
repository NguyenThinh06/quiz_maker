import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { submitExamAttemptSchema } from "@/lib/validations/exam";
import { submitExamAttempt } from "@/services/exam.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }

    const { code } = await context.params;
    const body = await request.json();
    const parsed = submitExamAttemptSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dữ liệu nộp bài không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const result = await submitExamAttempt(
      code,
      session?.user?.id,
      parsed.data.answers,
      parsed.data.startedAt ? new Date(parsed.data.startedAt) : undefined,
      parsed.data.guestName,
      parsed.data.accessCode,
      parsed.data.tabSwitchCount,
      parsed.data.tabSwitchLogs,
    );

    return NextResponse.json(
      {
        message: "Nộp bài kiểm tra thành công.",
        result,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
