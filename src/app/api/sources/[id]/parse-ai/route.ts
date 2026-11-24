import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { MAX_IMPORT_TEXT_LENGTH } from "@/lib/import/questions";
import { parseSourceWithAi } from "@/services/ocr.service";

const parseAiSchema = z
  .object({
    rawText: z.string().max(MAX_IMPORT_TEXT_LENGTH).optional(),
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
    const parsed = parseAiSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu yêu cầu không hợp lệ." },
        { status: 400 },
      );
    }

    const result = await parseSourceWithAi(
      id,
      session.user.id,
      parsed.data?.rawText,
    );
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
