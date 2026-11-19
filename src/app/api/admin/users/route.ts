import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { listAllUsers, ForbiddenError } from "@/services/admin.service";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập." },
        { status: 401 },
      );
    }

    const users = await listAllUsers(session.user.id);
    return NextResponse.json({ users });
  } catch (error: unknown) {
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Lỗi tải danh sách người dùng." },
      { status: 500 },
    );
  }
}
