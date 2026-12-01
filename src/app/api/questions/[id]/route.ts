import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getQuestionById,
  updateQuestionAndRegrade,
  deleteQuestion,
} from "@/services/question.service";
import { updateQuestionSchema } from "@/lib/validations/question";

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

    const { id } = await context.params;

    try {
      const question = await getQuestionById(id, session.user.id);
      return NextResponse.json({ data: question });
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

    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      return apiErrorResponse(error);
    }

    const parsed = updateQuestionSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ";
      return NextResponse.json(
        { error: message, details: parsed.error.format() },
        { status: 400 },
      );
    }

    try {
      const { question, regradedAttemptsCount } =
        await updateQuestionAndRegrade(id, session.user.id, parsed.data);
      return NextResponse.json({
        data: question,
        regradedAttemptsCount,
      });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteParams) {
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

    const { id } = await context.params;

    try {
      await deleteQuestion(id, session.user.id);
      return NextResponse.json({ success: true });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
