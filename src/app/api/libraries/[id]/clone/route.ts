import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { cloneLibrary } from "@/services/library.service";
import { z } from "zod";

const cloneSchema = z.object({
  customName: z.string().trim().max(100).optional(),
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
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để lưu bộ đề về thư viện của bạn." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const text = await request.text();
    const { customName } = cloneSchema.parse(
      text.trim() ? JSON.parse(text) : {},
    );

    const cloned = await cloneLibrary(id, session.user.id, customName);

    return NextResponse.json(
      {
        message: "Đã sao chép bộ đề về thư viện cá nhân thành công!",
        data: cloned,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
