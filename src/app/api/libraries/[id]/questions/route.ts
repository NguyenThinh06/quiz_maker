import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getQuestionsByLibrary,
  createQuestion,
} from "@/services/question.service";
import { createQuestionSchema } from "@/lib/validations/question";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteParams) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id: libraryId } = await context.params;

    try {
      const questions = await getQuestionsByLibrary(libraryId, session.user.id);
      return NextResponse.json({ data: questions });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request, context: RouteParams) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id: libraryId } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      return apiErrorResponse(error);
    }

    const parsed = createQuestionSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ";
      return NextResponse.json(
        { error: message, details: parsed.error.format() },
        { status: 400 },
      );
    }

    try {
      const newQuestion = await createQuestion(
        libraryId,
        session.user.id,
        parsed.data,
      );
      return NextResponse.json({ data: newQuestion }, { status: 201 });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
