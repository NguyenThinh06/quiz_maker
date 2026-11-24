import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { runSourceOcr } from "@/services/ocr.service";

const ocrSchema = z
  .object({
    mode: z.enum(["auto", "worker", "gemini"]).optional(),
    language: z.string().trim().max(30).optional(),
  })
  .optional();

export async function POST(
  request: Request,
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
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Chưa đăng nhập hoặc tài khoản bị khóa." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));
    const parsed = ocrSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tham số OCR không hợp lệ." },
        { status: 400 },
      );
    }

    const result = await runSourceOcr(id, session.user.id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
