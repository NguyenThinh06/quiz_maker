import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  getQuestionsByLibrary,
  createQuestion,
} from "@/services/question.service";
import { createQuestionSchema } from "@/lib/validations/question";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id: libraryId } = await context.params;

  try {
    const questions = await getQuestionsByLibrary(libraryId, session.user.id);
    return NextResponse.json({ data: questions });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ" }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id: libraryId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu JSON không hợp lệ" },
      { status: 400 },
    );
  }

  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ", details: parsed.error.format() },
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
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ" }, { status: 500 });
  }
}
