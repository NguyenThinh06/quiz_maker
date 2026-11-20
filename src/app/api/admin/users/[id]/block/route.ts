import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { setUserBlockStatus } from "@/services/admin.service";
import { z } from "zod";

const blockSchema = z.object({
  isBlocked: z.boolean(),
});

export async function PATCH(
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
        { error: "Vui lòng đăng nhập." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = blockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Trạng thái khóa không hợp lệ." },
        { status: 400 },
      );
    }

    const updatedUser = await setUserBlockStatus(
      session.user.id,
      id,
      parsed.data.isBlocked,
    );

    return NextResponse.json({
      message: parsed.data.isBlocked
        ? "Đã khóa tài khoản thành công."
        : "Đã mở khóa tài khoản thành công.",
      user: updatedUser,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
