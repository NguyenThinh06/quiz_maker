import { NextResponse } from "next/server";
import { getPublicLibraries } from "@/services/library.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const topic = searchParams.get("topic") || undefined;
    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");

    const limit = limitParam
      ? Math.min(100, Math.max(1, parseInt(limitParam, 10)))
      : 50;
    const offset = offsetParam ? Math.max(0, parseInt(offsetParam, 10)) : 0;

    const result = await getPublicLibraries({
      search,
      topic,
      limit,
      offset,
    });

    return NextResponse.json({
      data: result.items,
      total: result.total,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Lỗi tải danh sách đề thi công khai";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
