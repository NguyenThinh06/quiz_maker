import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";

import { MAX_IMPORT_TEXT_LENGTH } from "@/lib/import/questions";
import { updateSourceText } from "@/services/import.service";

const contentSchema = z.object({
  rawText: z.string().max(MAX_IMPORT_TEXT_LENGTH),
});

export async function PUT(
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
    if (!session?.user?.id || session.user.isBlocked) {
      return NextResponse.json(
        { error: "Chưa đăng nhập hoặc tài khoản bị khóa." },
        { status: 401 },
      );
    }
    try {
      const { id } = await context.params;
      const { rawText } = contentSchema.parse(await request.json());
      const source = await updateSourceText(id, session.user.id, rawText);
      return NextResponse.json({ source });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
