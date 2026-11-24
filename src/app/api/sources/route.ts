import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import {
  uploadAndCreateSource,
  getSourcesByUser,
  deleteSources,
} from "@/services/source.service";
import { sourceMimeType, MAX_FILE_SIZE } from "@/lib/validations/source";

export async function GET() {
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
        { error: "Chưa đăng nhập hoặc tài khoản bị khóa." },
        { status: 401 },
      );
    }
    try {
      return NextResponse.json({
        data: await getSourcesByUser(session.user.id),
      });
    } catch (error) {
      return apiErrorResponse(error);
    }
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
    if (!session?.user?.id || session.user.isBlocked) {
      return NextResponse.json(
        { error: "Chưa đăng nhập hoặc tài khoản bị khóa." },
        { status: 401 },
      );
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Dữ liệu form không hợp lệ." },
        { status: 400 },
      );
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp tài liệu." },
        { status: 400 },
      );
    }
    const mimeType = sourceMimeType(file.name);
    if (!mimeType) {
      return NextResponse.json(
        {
          error:
            "Chỉ hỗ trợ Excel (.xlsx, .xls), CSV, JSON, PDF và ảnh (PNG, JPG, WebP).",
        },
        { status: 400 },
      );
    }
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Tệp phải có nội dung và không được vượt quá 10MB." },
        { status: 400 },
      );
    }
    const libraryId = form.get("libraryId");
    if (libraryId !== null && typeof libraryId !== "string") {
      return NextResponse.json(
        { error: "Mã thư viện không hợp lệ." },
        { status: 400 },
      );
    }
    try {
      const source = await uploadAndCreateSource(session.user.id, {
        fileName: file.name,
        fileSize: file.size,
        mimeType,
        libraryId: libraryId?.trim() || undefined,
        buffer: Buffer.from(await file.arrayBuffer()),
      });
      return NextResponse.json({ data: source }, { status: 201 });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}

const deleteSchema = z.object({
  sourceIds: z.array(z.string().trim().min(1)).min(1).max(2000),
});

export async function DELETE(request: Request) {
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
        { error: "Chưa đăng nhập hoặc tài khoản bị khóa." },
        { status: 401 },
      );
    }
    try {
      const { sourceIds } = deleteSchema.parse(await request.json());
      const result = await deleteSources(sourceIds, session.user.id);
      return NextResponse.json({ success: true, count: result.count });
    } catch (error) {
      return apiErrorResponse(error);
    }
  } catch (error) {
    return apiErrorResponse(error);
  }
}
