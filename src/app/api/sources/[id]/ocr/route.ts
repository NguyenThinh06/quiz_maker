import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  processOcrJob,
  updateSourceText,
  NotFoundError,
  ForbiddenError,
} from "@/services/ocr.service";
import { prisma } from "@/lib/db/prisma";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const language = body.language || "vie+fra";

    const updatedSource = await processOcrJob(id, session.user.id, language);

    return NextResponse.json({
      message: "Xử lý OCR hoàn tất.",
      source: updatedSource,
    });
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    const message =
      error instanceof Error ? error.message : "Lỗi xử lý OCR tài liệu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const source = await prisma.source.findUnique({
      where: { id },
    });

    if (!source) {
      return NextResponse.json(
        { error: "Tài liệu không tồn tại." },
        { status: 404 },
      );
    }
    if (source.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Không có quyền xem tài liệu này." },
        { status: 403 },
      );
    }

    return NextResponse.json({ source });
  } catch {
    return NextResponse.json(
      { error: "Lỗi kiểm tra trạng thái OCR." },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const { rawText } = body;

    if (typeof rawText !== "string") {
      return NextResponse.json(
        { error: "Nội dung văn bản không hợp lệ." },
        { status: 400 },
      );
    }

    const updatedSource = await updateSourceText(id, session.user.id, rawText);

    return NextResponse.json({
      message: "Lưu văn bản thành công.",
      source: updatedSource,
    });
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Lỗi cập nhật văn bản OCR." },
      { status: 500 },
    );
  }
}
