import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getQuizForTaking, submitQuiz } from "@/services/quiz.service";
import { submitAttemptSchema } from "@/lib/validations/attempt";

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
    const quizData = await getQuizForTaking(id, session?.user?.id);

    return NextResponse.json(quizData);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(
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
    const body = await request.json();
    const parsed = submitAttemptSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dữ liệu nộp bài không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const result = await submitQuiz(
      id,
      session?.user?.id,
      parsed.data.answers,
      parsed.data.startedAt ? new Date(parsed.data.startedAt) : undefined,
      parsed.data.guestName,
    );

    return NextResponse.json(
      {
        message: "Nộp bài thi thành công.",
        result,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
