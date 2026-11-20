import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/http/api-error";
import { getExamForTaking } from "@/services/exam.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const examData = await getExamForTaking(code);

    return NextResponse.json(examData);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
