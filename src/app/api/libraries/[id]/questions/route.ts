import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { NotFoundError, ForbiddenError } from "@/lib/errors";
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

export async function PATCH(request: Request, context: RouteParams) {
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

    const library = await prisma.library.findUnique({
      where: { id: libraryId },
      select: { userId: true },
    });
    if (!library) throw new NotFoundError("Thư viện không tồn tại.");
    if (library.userId !== session.user.id) {
      throw new ForbiddenError("Bạn không có quyền chỉnh sửa thư viện này.");
    }

    const body = await request.json().catch(() => ({}));

    if (body.action === "distribute_evenly" || body.pointsPerQuestion) {
      const questions = await prisma.question.findMany({
        where: { libraryId },
        select: { id: true },
      });

      if (questions.length === 0) {
        return NextResponse.json({
          message: "Thư viện không có câu hỏi nào.",
        });
      }

      const pointsPerQ = body.pointsPerQuestion
        ? Number(body.pointsPerQuestion)
        : Math.round((10 / questions.length) * 100) / 100;

      const safePoints = Math.max(0.05, Math.min(10.0, pointsPerQ));

      await prisma.question.updateMany({
        where: { libraryId },
        data: { points: safePoints },
      });

      const updatedQuestions = await prisma.question.findMany({
        where: { libraryId },
        orderBy: { orderIndex: "asc" },
      });

      return NextResponse.json({
        data: updatedQuestions,
        pointsPerQuestion: safePoints,
      });
    }

    return NextResponse.json(
      { error: "Hành động không hợp lệ." },
      { status: 400 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
