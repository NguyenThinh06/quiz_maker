import { apiErrorResponse } from "@/lib/http/api-error";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { createLibraryFromSource } from "@/services/import.service";
import { z } from "zod";

const createLibraryFromSourceSchema = z.object({
  name: z.string().trim().min(1, "Tên thư viện không được để trống"),
  topic: z.string().trim().optional(),
  customText: z
    .string()
    .max(10 * 1024 * 1024)
    .optional(),
});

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
    if (!session?.user?.id || session.user.isBlocked) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = createLibraryFromSourceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const library = await createLibraryFromSource(
      id,
      session.user.id,
      parsed.data.name,
      parsed.data.topic,
      parsed.data.customText,
    );

    return NextResponse.json(
      {
        message: "Tạo bài kiểm tra thành công.",
        library,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
