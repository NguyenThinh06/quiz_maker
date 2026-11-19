import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import {
  uploadAndCreateSource,
  getSourcesByUser,
  deleteSources,
} from "@/services/source.service";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/lib/validations/source";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const sources = await getSourcesByUser(session.user.id);
  return NextResponse.json({ data: sources });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu form không hợp lệ" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn file tài liệu để tải lên" },
      { status: 400 },
    );
  }

  const libraryId = formData.get("libraryId");
  const libraryIdStr =
    typeof libraryId === "string" && libraryId.trim()
      ? libraryId.trim()
      : undefined;

  let mimeType = file.type;
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".json")) {
    mimeType = "application/json";
  } else if (lowerName.endsWith(".csv")) {
    mimeType = "text/csv";
  } else if (lowerName.endsWith(".md")) {
    mimeType = "text/markdown";
  } else if (lowerName.endsWith(".txt")) {
    mimeType = "text/plain";
  } else if (lowerName.endsWith(".xlsx")) {
    mimeType =
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  } else if (lowerName.endsWith(".xls")) {
    mimeType = "application/vnd.ms-excel";
  }

  // Validate mime type
  if (
    !ALLOWED_MIME_TYPES.includes(
      mimeType as (typeof ALLOWED_MIME_TYPES)[number],
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Định dạng file không hỗ trợ. Vui lòng tải lên PDF, Excel (.xlsx, .xls), JSON, CSV, Markdown hoặc hình ảnh (PNG, JPEG, WebP)",
      },
      { status: 400 },
    );
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Kích thước file không được vượt quá 10MB" },
      { status: 400 },
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const source = await uploadAndCreateSource(session.user.id, {
      fileName: file.name,
      fileSize: file.size,
      mimeType: mimeType as (typeof ALLOWED_MIME_TYPES)[number],
      libraryId: libraryIdStr,
      buffer,
    });

    return NextResponse.json({ data: source }, { status: 201 });
  } catch (err: unknown) {
    console.error("Upload error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Đã có lỗi xảy ra khi tải file lên kho lưu trữ",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const sourceIds = Array.isArray(body?.sourceIds) ? body.sourceIds : [];

    if (sourceIds.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất 1 tài liệu để xóa" },
        { status: 400 },
      );
    }

    const result = await deleteSources(sourceIds, session.user.id);
    return NextResponse.json({ success: true, count: result.count });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Lỗi xóa danh sách tài liệu.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
