import { apiErrorResponse } from "@/lib/http/api-error";

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { importSourcesIntoLibrary } from "@/services/import.service";
import { z } from "zod";

const appendSourcesSchema = z.object({
  sourceIds: z
    .array(z.string().trim().min(1))
    .min(1, "Vui lòng chọn ít nhất 1 tài liệu")
    .max(2000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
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
        { error: "Vui lòng đăng nhập để thực hiện thao tác." },
        { status: 401 },
      );
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = appendSourcesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ." },
        { status: 400 },
      );
    }

    const result = await importSourcesIntoLibrary(
      id,
      parsed.data.sourceIds,
      session.user.id,
    );

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
