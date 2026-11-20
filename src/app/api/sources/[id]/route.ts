import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getSourceById, deleteSource } from "@/services/source.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteParams) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id || session.user.isBlocked) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id } = await context.params;

    try {
      const source = await getSourceById(id, session.user.id);
      return NextResponse.json({ data: source });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteParams) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id || session.user.isBlocked) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id } = await context.params;

    try {
      await deleteSource(id, session.user.id);
      return NextResponse.json({ success: true });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
