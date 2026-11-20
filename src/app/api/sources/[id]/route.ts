import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getSourceById, deleteSource } from "@/services/source.service";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.isBlocked) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const source = await getSourceById(id, session.user.id);
    return NextResponse.json({ data: source });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.isBlocked) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    await deleteSource(id, session.user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ" }, { status: 500 });
  }
}
