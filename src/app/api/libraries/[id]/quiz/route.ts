import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getQuizForTaking,
  submitQuiz,
  NotFoundError,
  ForbiddenError,
} from "@/services/quiz.service";
import { submitAttemptSchema } from "@/lib/validations/attempt";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để làm bài thi." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const quizData = await getQuizForTaking(id, session.user.id);

    return NextResponse.json(quizData);
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Lỗi tải thông tin bài kiểm tra." },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để nộp bài thi." },
        { status: 401 },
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
      session.user.id,
      parsed.data.answers,
      body.startedAt ? new Date(body.startedAt) : undefined,
    );

    return NextResponse.json(
      {
        message: "Nộp bài thi thành công.",
        result,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : "Lỗi nộp bài thi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
