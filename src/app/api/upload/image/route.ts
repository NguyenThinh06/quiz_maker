import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth/auth";
import { apiErrorResponse } from "@/lib/http/api-error";
import {
  uploadImageToR2,
  deleteImageFromR2,
  parseR2KeyFromUrl,
} from "@/lib/storage/r2";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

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

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Vui lòng chọn một tệp hình ảnh để tải lên." },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error:
            "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WEBP, GIF.",
        },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Kích thước hình ảnh tối đa là 5MB." },
        { status: 400 },
      );
    }

    const extMap: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
    };
    const extension = extMap[file.type] || "webp";
    const fileName = `questions/${session.user.id}/${Date.now()}-${randomUUID().slice(0, 8)}.${extension}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadImageToR2(buffer, fileName, file.type);

    return NextResponse.json({ data: { url } }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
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

    const body = await request.json().catch(() => ({}));
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Thiếu thông tin URL hình ảnh cần xóa." },
        { status: 400 },
      );
    }

    const key = parseR2KeyFromUrl(url);
    if (!key) {
      return NextResponse.json(
        { error: "Đường dẫn ảnh không hợp lệ." },
        { status: 400 },
      );
    }

    // Security check: Only allow deleting images that belong to user's folder or ADMIN
    const isOwner = key.startsWith(`questions/${session.user.id}/`);
    const isAdmin = session.user.role === "ADMIN";

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Bạn không có quyền xóa tệp ảnh này." },
        { status: 403 },
      );
    }

    await deleteImageFromR2(key);

    return NextResponse.json({
      success: true,
      message: "Đã xóa ảnh thành công.",
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
