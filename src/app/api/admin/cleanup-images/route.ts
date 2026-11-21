import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import { cleanupOrphanedImages } from "@/services/admin.service";

export async function POST() {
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
        { error: "Vui lòng đăng nhập với tài khoản Quản trị viên." },
        { status: 401 },
      );
    }

    const result = await cleanupOrphanedImages(session.user.id);

    return NextResponse.json({
      success: true,
      data: result,
      message: `Đã dọn dẹp thành công ${result.deletedCount}/${result.orphanedCount} hình ảnh mồ côi (giải phóng ${Math.round(result.freedBytes / 1024)} KB).`,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
