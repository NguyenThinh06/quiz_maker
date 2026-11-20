import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ImportValidationError } from "@/lib/import/questions";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

export function importErrorResponse(error: unknown) {
  if (error instanceof NotFoundError || error instanceof ForbiddenError) {
    return NextResponse.json(
      { error: error.message },
      { status: error instanceof NotFoundError ? 404 : 403 },
    );
  }
  if (
    error instanceof ImportValidationError ||
    error instanceof ZodError ||
    error instanceof SyntaxError
  ) {
    return NextResponse.json(
      {
        error:
          error instanceof ZodError
            ? error.issues[0]?.message
            : error instanceof SyntaxError
              ? "Dữ liệu JSON không hợp lệ."
              : error.message,
      },
      { status: 400 },
    );
  }
  console.error("[import] Request failed", error);
  return NextResponse.json(
    { error: "Không thể xử lý tài liệu. Vui lòng thử lại sau." },
    { status: 500 },
  );
}
