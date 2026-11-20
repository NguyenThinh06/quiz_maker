import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getLibraries, createLibrary } from "@/services/library.service";
import {
  createLibrarySchema,
  libraryQuerySchema,
} from "@/lib/validations/library";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = libraryQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      sortBy: searchParams.get("sortBy") || undefined,
      sortOrder: searchParams.get("sortOrder") || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: "Tham số không hợp lệ", details: parsedQuery.error.format() },
        { status: 400 },
      );
    }

    const libraries = await getLibraries(session.user.id, parsedQuery.data);
    return NextResponse.json({ data: libraries });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (session?.user?.isBlocked) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa." },
        { status: 403 },
      );
    }
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      return apiErrorResponse(error);
    }

    const parsed = createLibrarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const newLibrary = await createLibrary(session.user.id, parsed.data);
    return NextResponse.json({ data: newLibrary }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
