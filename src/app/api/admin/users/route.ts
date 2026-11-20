import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { listAllUsers } from "@/services/admin.service";

export async function GET() {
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

    const users = await listAllUsers(session.user.id);
    return NextResponse.json({ users });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
