import { apiErrorResponse } from "@/lib/http/api-error";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { updateUserRole } from "@/services/admin.service";
import { Role } from "@prisma/client";
import { z } from "zod";

const roleSchema = z.object({
  role: z.enum(Role, {
    message: "Vai trò không hợp lệ (chỉ chấp nhận USER hoặc ADMIN).",
  }),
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
    const parsed = roleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Vai trò không hợp lệ." },
        { status: 400 },
      );
    }

    const updatedUser = await updateUserRole(
      session.user.id,
      id,
      parsed.data.role,
    );

    return NextResponse.json({
      message: `Đã cập nhật phân quyền thành ${parsed.data.role === Role.ADMIN ? "Quản trị viên" : "Giáo viên"}.`,
      user: updatedUser,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
