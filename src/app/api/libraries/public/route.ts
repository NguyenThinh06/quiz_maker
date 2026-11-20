import { publicLibraryQuerySchema } from "@/lib/validations/library";
import { apiErrorResponse } from "@/lib/http/api-error";
import { NextResponse } from "next/server";
import { getPublicLibraries } from "@/services/library.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = publicLibraryQuerySchema.parse(
      Object.fromEntries(searchParams),
    );
    const result = await getPublicLibraries(query);

    return NextResponse.json({
      data: result.items,
      total: result.total,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
