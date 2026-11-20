import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  cloneLibrary,
  NotFoundError,
  ForbiddenError,
} from "@/services/library.service";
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
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để lưu bộ đề về thư viện của bạn." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    let customName: string | undefined;

    try {
      const body = await request.json();
      const parsed = cloneSchema.safeParse(body);
      if (parsed.success) {
        customName = parsed.data.customName;
      }
    } catch {
      // Body is optional
    }

    const cloned = await cloneLibrary(id, session.user.id, customName);

    return NextResponse.json(
      {
        message: "Đã sao chép bộ đề về thư viện cá nhân thành công!",
        data: cloned,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    const message =
      error instanceof Error ? error.message : "Lỗi sao chép đề thi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
