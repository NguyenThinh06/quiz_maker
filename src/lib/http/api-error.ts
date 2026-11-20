import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ApplicationError } from "@/lib/errors";

export function apiErrorResponse(error: unknown) {
  if (error instanceof ApplicationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return NextResponse.json(
      {
        error:
          error instanceof ZodError
            ? (error.issues[0]?.message ?? "Dữ liệu không hợp lệ.")
            : "Dữ liệu JSON không hợp lệ.",
      },
      { status: 400 },
    );
  }
  console.error({ event: "api.request.failed", error });
  return NextResponse.json(
    { error: "Không thể xử lý yêu cầu. Vui lòng thử lại sau." },
    { status: 500 },
  );
}
